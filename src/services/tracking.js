import {
  collection, doc, getDocs, query, runTransaction, serverTimestamp, Timestamp, where,
} from 'firebase/firestore/lite';

export function trackingError(message) {
  return Object.assign(new Error(message), { code: 'tracking/validation' });
}

async function listRecords(db, collectionName, uid, vehicleId, extra = []) {
  const snapshot = await getDocs(query(collection(db, collectionName),
    where('ownerUid', '==', uid), where('vehicleId', '==', vehicleId), ...extra));
  return snapshot.docs.map((record) => {
    const data = record.data();
    return { ...data, id: record.id, date: data.date.toMillis(), createdAt: data.createdAt.toMillis() };
  }).sort((first, second) => second.date - first.date || second.createdAt - first.createdAt);
}

export async function loadTracking(db, uid, vehicleId) {
  const [logs, expenses] = await Promise.all([
    listRecords(db, 'mileageLogs', uid, vehicleId),
    listRecords(db, 'expenses', uid, vehicleId, [where('type', '==', 'maintenance')]),
  ]);
  return { logs, expenses };
}

function vehicleData(snapshot, uid) {
  const vehicle = snapshot.data();
  if (!vehicle || vehicle.ownerUid !== uid || vehicle.archived) throw trackingError('Ce véhicule est indisponible.');
  return vehicle;
}

export async function recordMileage(db, uid, vehicleId, { date, mileage }) {
  const vehicleRef = doc(db, 'vehicles', vehicleId);
  const logRef = doc(db, 'mileageLogs', `${vehicleId}_${date}`);
  return runTransaction(db, async (transaction) => {
    const vehicle = vehicleData(await transaction.get(vehicleRef), uid);
    const previous = (await transaction.get(logRef)).data();
    if (previous) {
      if (previous.mileage !== mileage) throw trackingError('Un relevé existe déjà à cette date.');
      return { currentMileage: vehicle.currentMileage };
    }
    if (vehicle.lastMileageDate && date <= vehicle.lastMileageDate.toMillis()) {
      throw trackingError('La date doit suivre celle du dernier relevé.');
    }
    if (mileage < vehicle.currentMileage) throw trackingError('Le kilométrage doit atteindre au moins le kilométrage actuel.');

    const timestamp = Timestamp.fromMillis(date);
    // Le relevé et le compteur ne peuvent être enregistrés que dans la même transaction.
    transaction.set(logRef, { ownerUid: uid, vehicleId, date: timestamp, mileage, createdAt: serverTimestamp() });
    transaction.update(vehicleRef, {
      currentMileage: mileage, lastMileageDate: timestamp,
      lastMileageLogId: logRef.id, updatedAt: serverTimestamp(),
    });
    return { currentMileage: mileage };
  });
}

export async function recordMaintenance(db, uid, vehicleId, { date, mileage, operation, cost }) {
  const vehicleRef = doc(db, 'vehicles', vehicleId);
  const expenseRef = doc(db, 'expenses', `${vehicleId}_${operation}_${date}`);
  await runTransaction(db, async (transaction) => {
    const vehicle = vehicleData(await transaction.get(vehicleRef), uid);
    const previous = (await transaction.get(expenseRef)).data();
    if (previous) {
      if (previous.mileage !== mileage || previous.cost !== cost) {
        throw trackingError('Cette opération est déjà enregistrée à cette date.');
      }
      return;
    }
    if (mileage > vehicle.currentMileage) {
      throw trackingError('Ajoutez d’abord un relevé de kilométrage pour atteindre le compteur de cette intervention.');
    }
    transaction.set(expenseRef, {
      ownerUid: uid, vehicleId, type: 'maintenance', operation, mileage, cost,
      date: Timestamp.fromMillis(date), createdAt: serverTimestamp(),
    });
  });
}

export async function saveTrackingSettings(db, uid, vehicleId, { weeklyEstimate, operation, rule }) {
  const reference = doc(db, 'vehicles', vehicleId);
  return runTransaction(db, async (transaction) => {
    const vehicle = vehicleData(await transaction.get(reference), uid);
    const maintenanceRules = { ...vehicle.maintenanceRules };
    if (operation) {
      if (rule) maintenanceRules[operation] = rule;
      else delete maintenanceRules[operation];
    }
    transaction.update(reference, { weeklyEstimate, maintenanceRules, updatedAt: serverTimestamp() });
    return { weeklyEstimate, maintenanceRules };
  });
}
