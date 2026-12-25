import {
  collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, setDoc, updateDoc, where,
} from 'firebase/firestore/lite';
import { compareVehicles } from '../utils/format.js';

export async function listVehicles(db, ownerUid) {
  // Une requête sans filtre propriétaire serait refusée par les règles Firestore.
  const ownedVehicles = query(collection(db, 'vehicles'), where('ownerUid', '==', ownerUid));
  const result = await getDocs(ownedVehicles);
  return result.docs.filter((snapshot) => !snapshot.data().archived).map((snapshot) => {
    const { modelId, modelLabel, licensePlate, manufacturingYear, currentMileage, weeklyEstimate, maintenanceRules } = snapshot.data();
    return { id: snapshot.id, modelId, modelLabel, licensePlate, manufacturingYear, currentMileage,
      ...(weeklyEstimate !== undefined ? { weeklyEstimate } : {}),
      ...(maintenanceRules ? { maintenanceRules } : {}) };
  }).sort(compareVehicles);
}

export function newVehicleId(db) {
  return doc(collection(db, 'vehicles')).id;
}

export async function createVehicle(db, ownerUid, id, vehicle) {
  const reference = doc(db, 'vehicles', id);
  try {
    await setDoc(reference, {
      ...vehicle,
      ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error.code !== 'permission-denied') throw error;
    // Une première tentative peut avoir abouti malgré une réponse perdue.
    const existing = await getDoc(reference).catch(() => null);
    if (!existing?.exists() || existing.data().ownerUid !== ownerUid
      || !Object.entries(vehicle).every(([key, value]) => existing.data()[key] === value)) throw error;
  }

  return { id, ...vehicle };
}

export async function updateVehicle(db, id, vehicle) {
  await updateDoc(doc(db, 'vehicles', id), { ...vehicle, updatedAt: serverTimestamp() });
  return { id, ...vehicle };
}

export async function deleteVehicle(db, id) {
  const reference = doc(db, 'vehicles', id);
  await runTransaction(db, async (transaction) => {
    const existing = (await transaction.get(reference)).data();
    if (!existing?.archived) transaction.update(reference, { archived: true, updatedAt: serverTimestamp() });
  });
  return id;
}
