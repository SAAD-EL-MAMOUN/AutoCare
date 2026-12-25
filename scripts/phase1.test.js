import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, createUserWithEmailAndPassword, deleteUser,
  inMemoryPersistence, initializeAuth, signInWithEmailAndPassword, signOut,
} from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore,
  serverTimestamp, setDoc, setLogLevel, updateDoc,
} from 'firebase/firestore/lite';
import { listCarModels } from '../src/services/catalog.js';
import { ensureProfile } from '../src/services/profile.js';
import { createVehicle, deleteVehicle, listVehicles, newVehicleId, updateVehicle } from '../src/services/vehicles.js';
import { validateCredentials, validateVehicle } from '../src/utils/validation.js';
import { loadExpenses, loadTracking, newFuelId, recordFuel, recordMaintenance, recordMileage, saveTrackingSettings } from '../src/services/tracking.js';
import { deleteDeadline, listDeadlines, newDeadlineId, writeDeadline } from '../src/services/deadlines.js';
import { deadlineStatus, reminderDates } from '../src/utils/deadlines.js';
import { fuelConsumption, monthlyExpenses } from '../src/utils/expenses.js';
import { dailyDistance, parseDate, predictMaintenance } from '../src/utils/maintenance.js';

const emulatorHost = '127.0.0.1';
const projectId = 'demo-autocare';
setLogLevel('silent');
const sampleVehicle = {
  modelId: null,
  modelLabel: 'Dacia Logan',
  licensePlate: '12345-A-6',
  manufacturingYear: 2019,
  currentMileage: 0,
};

function client(name) {
  const app = initializeApp({ apiKey: 'demo-autocare-api-key', projectId }, name);
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, emulatorHost, 8080);
  return { app, auth, db };
}

test('Validation de la connexion et du formulaire véhicule', () => {
  assert.deepEqual(validateCredentials('  conducteur@example.test ', '123456', true), {});
  assert.deepEqual(Object.keys(validateCredentials('incorrect', '123', true)), ['email', 'password']);
  const form = { ...sampleVehicle, licensePlate: ' 12345-a-6 ', manufacturingYear: '2019', currentMileage: '0' };
  assert.deepEqual(validateVehicle(form), { errors: {}, vehicle: sampleVehicle });
  for (const mileage of ['-1', '1.5', '1e4', '', '9007199254740992']) {
    assert.ok(validateVehicle({ ...form, currentMileage: mileage }).errors.currentMileage);
  }
  assert.ok(validateVehicle({ ...form, manufacturingYear: '9999' }).errors.manufacturingYear);
});

test('Distance réelle, échéance mensuelle et absence de données', () => {
  assert.equal(parseDate('2026-02-29'), null);
  assert.deepEqual(dailyDistance([], 140), { value: 20, estimated: true });
  const january = parseDate('2024-01-31');
  const february = parseDate('2024-02-14');
  assert.deepEqual(dailyDistance([{ mileage: 100, date: january }, { mileage: 240, date: february }], 140),
    { value: 10, estimated: false });
  assert.deepEqual(dailyDistance([{ mileage: 100, date: january }, { mileage: 100, date: february }], 140),
    { value: 0, estimated: false });
  const rule = { intervalKm: 500, intervalMonths: 1 };
  const last = { mileage: 100, date: january };
  assert.equal(predictMaintenance(rule, null, 240, 0, february).status, 'unknown');
  assert.equal(predictMaintenance(rule, last, 240, 0, february).dueDate, parseDate('2024-02-29'));
  assert.equal(predictMaintenance(rule, last, 590, 10, february).dueDate, parseDate('2024-02-15'));
  assert.equal(predictMaintenance(rule, last, 610, 0, february).status, 'overdue');
  assert.equal(predictMaintenance({ intervalKm: 500, intervalMonths: null }, last, 240, 0, february).dueDate, null);
});

test('Consommation de plein à plein, dépenses mensuelles et dates de rappel', () => {
  const date = parseDate('2026-01-10');
  const entries = [
    { type: 'fuel', date, mileage: 100, liters: 40, fullTank: true, cost: 400 },
    { type: 'fuel', date, mileage: 220, liters: 10, fullTank: false, cost: 100.25 },
    { type: 'fuel', date, mileage: 500, liters: 22, fullTank: true, cost: 220.25 },
    { type: 'fuel', date, mileage: 600, liters: 12, fullTank: false, cost: 120 },
    { type: 'maintenance', date, cost: 325.50 },
  ];
  assert.equal(fuelConsumption(entries).value, 8);
  assert.equal(fuelConsumption(entries.slice(0, 2)), null);
  assert.deepEqual(monthlyExpenses(entries, new Date(2026, 0, 15), 1).map(({ key, fuel, maintenance }) =>
    [key, fuel, maintenance]), [['2026-01', 840.5, 325.5]]);
  assert.equal(reminderDates(date, 7, new Date(2026, 0, 1).getTime()), new Date(2026, 0, 3, 9).getTime());
  assert.equal(reminderDates(date, 7, new Date(2026, 0, 9).getTime()), new Date(2026, 0, 10, 9).getTime());
  assert.equal(reminderDates(date, 7, new Date(2026, 0, 11).getTime()), null);
  assert.equal(deadlineStatus(date, date).label, 'Aujourd’hui');
});

test('Authentification, API catalogue et isolation Firestore', async (context) => {
  const first = client('first-owner');
  const second = client('second-owner');
  const password = 'test-autocare-2026';
  const firstEmail = `first-${randomUUID()}@example.test`;
  const secondEmail = `second-${randomUUID()}@example.test`;
  const denied = { code: 'permission-denied' };
  let firstUser;
  let secondUser;
  let vehicleId;

  try {
    await context.test('Inscription, validation des identifiants et reconnexion', async () => {
      firstUser = (await createUserWithEmailAndPassword(first.auth, firstEmail, password)).user;
      secondUser = (await createUserWithEmailAndPassword(second.auth, secondEmail, password)).user;
      await signOut(first.auth);
      assert.equal(first.auth.currentUser, null);
      await assert.rejects(signInWithEmailAndPassword(first.auth, firstEmail, 'mot-de-passe-incorrect'));
      assert.equal((await signInWithEmailAndPassword(first.auth, firstEmail, password)).user.uid, firstUser.uid);
    });

    await context.test('Création du profil, nouvelle tentative et lecture privée', async () => {
      await Promise.all([ensureProfile(first.db, firstUser), ensureProfile(first.db, firstUser)]);
      assert.equal((await getDoc(doc(first.db, 'users', firstUser.uid))).data().email, firstEmail);
      await assert.rejects(getDoc(doc(second.db, 'users', firstUser.uid)), denied);
    });

    await context.test('Catalogue REST authentifié et lecture seule', async () => {
      const models = await listCarModels({ projectId, emulatorHost, user: first.auth.currentUser });
      assert.equal(models.length, 8);
      const megane = models.find((model) => model.label === 'Renault Mégane II GT 2.0T');
      assert.ok(megane?.isDemonstration);
      assert.deepEqual(megane.defaultMaintenanceRules.oilChange, { intervalKm: 10000, intervalMonths: 12 });
      await assert.rejects(setDoc(doc(first.db, 'carModels', 'test'), { label: 'Test' }), denied);
      const anonymous = await fetch(
        `http://${emulatorHost}:8080/v1/projects/${projectId}/databases/(default)/documents/carModels`,
      );
      assert.equal(anonymous.status, 403);
    });

    await context.test('Ajout, rejeu, lecture et modification du garage', async () => {
      vehicleId = newVehicleId(first.db);
      const vehicle = { ...sampleVehicle, modelId: 'dacia-logan' };
      await createVehicle(first.db, firstUser.uid, vehicleId, vehicle);
      await createVehicle(first.db, firstUser.uid, vehicleId, vehicle);
      assert.deepEqual(await listVehicles(first.db, firstUser.uid), [{ id: vehicleId, ...vehicle }]);
      const update = { ...vehicle, modelId: null, modelLabel: 'Mon véhicule', currentMileage: 120000 };
      await updateVehicle(first.db, vehicleId, update);
      assert.deepEqual(await listVehicles(first.db, firstUser.uid), [{ id: vehicleId, ...update }]);
      await assert.rejects(updateVehicle(first.db, vehicleId, { ...update, currentMileage: -1 }), denied);
      await assert.rejects(updateVehicle(first.db, vehicleId, { ...update, modelId: 'dacia-logan' }), denied);
    });

    await context.test('Accès croisé, transfert de propriétaire et collections futures refusés', async () => {
      assert.deepEqual(await listVehicles(second.db, secondUser.uid), []);
      await assert.rejects(listVehicles(second.db, firstUser.uid), denied);
      await assert.rejects(getDocs(collection(first.db, 'vehicles')), denied);
      await assert.rejects(getDoc(doc(second.db, 'vehicles', vehicleId)), denied);
      await assert.rejects(updateVehicle(second.db, vehicleId, sampleVehicle), denied);
      await assert.rejects(deleteVehicle(second.db, vehicleId), denied);
      await assert.rejects(updateDoc(doc(first.db, 'vehicles', vehicleId), {
        ownerUid: secondUser.uid,
        updatedAt: serverTimestamp(),
      }), denied);
      for (const collectionName of ['mileageLogs', 'expenses', 'deadlines']) {
        await assert.rejects(setDoc(doc(first.db, collectionName, 'test'), { ownerUid: firstUser.uid, vehicleId }), denied);
      }
    });

    await context.test('Relevés atomiques, entretiens privés et intervalles personnalisés', async () => {
      const firstDate = parseDate('2024-01-10');
      const secondDate = parseDate('2024-01-24');
      const uid = firstUser.uid;
      await assert.rejects(recordMileage(first.db, uid, vehicleId, { date: firstDate, mileage: 100 }));
      await recordMileage(first.db, uid, vehicleId, { date: firstDate, mileage: 120000 });
      await recordMileage(first.db, uid, vehicleId, { date: secondDate, mileage: 120140 });
      await recordMileage(first.db, uid, vehicleId, { date: secondDate, mileage: 120140 });
      await assert.rejects(recordMileage(first.db, uid, vehicleId, { date: firstDate + 86400000, mileage: 120150 }));
      await assert.rejects(updateDoc(doc(first.db, 'vehicles', vehicleId), {
        currentMileage: 130000, updatedAt: serverTimestamp(),
      }), denied);
      await recordMaintenance(first.db, uid, vehicleId, { date: secondDate, mileage: 120140, operation: 'oilChange', cost: 350.5 });
      await recordMaintenance(first.db, uid, vehicleId, { date: secondDate, mileage: 120140, operation: 'oilChange', cost: 350.5 });
      await assert.rejects(recordMaintenance(first.db, uid, vehicleId, {
        date: secondDate, mileage: 130000, operation: 'brakePads', cost: 350.5,
      }));
      await saveTrackingSettings(first.db, uid, vehicleId, {
        weeklyEstimate: 350, operation: 'oilChange', rule: { intervalKm: 9000, intervalMonths: 12 },
      });
      const { logs, expenses } = await loadTracking(first.db, uid, vehicleId);
      assert.equal(logs.length, 2);
      assert.equal(expenses.length, 1);
      assert.equal(expenses[0].cost, 350.5);
      const [saved] = await listVehicles(first.db, uid);
      assert.equal(saved.currentMileage, 120140);
      assert.equal(saved.maintenanceRules.oilChange.intervalKm, 9000);
      await assert.rejects(loadTracking(second.db, uid, vehicleId), denied);
      await assert.rejects(getDoc(doc(second.db, 'expenses', expenses[0].id)), denied);
    });

    await context.test('Plein, relevé, compteur et dépense restent atomiques et privés', async () => {
      const uid = firstUser.uid;
      const date = parseDate('2024-02-01');
      const fullTank = { expenseId: newFuelId(first.db), date, mileage: 120200, liters: 45, cost: 500, fullTank: true };
      await recordFuel(first.db, uid, vehicleId, fullTank);
      await recordFuel(first.db, uid, vehicleId, fullTank);
      await recordFuel(first.db, uid, vehicleId, {
        ...fullTank, expenseId: newFuelId(first.db), mileage: 120350, liters: 10, cost: 100, fullTank: false,
      });
      await recordFuel(first.db, uid, vehicleId, {
        ...fullTank, expenseId: newFuelId(first.db), date: parseDate('2024-02-07'), mileage: 120700, liters: 25, cost: 250,
      });
      const { logs, expenses } = await loadTracking(first.db, uid, vehicleId);
      assert.equal(logs.length, 5);
      assert.equal(fuelConsumption(expenses).value, 7);
      assert.equal((await loadExpenses(first.db, uid)).length, 4);
      assert.equal((await loadExpenses(second.db, secondUser.uid)).length, 0);
      assert.equal((await listVehicles(first.db, uid))[0].currentMileage, 120700);
      await assert.rejects(setDoc(doc(first.db, 'expenses', 'without-log'), {
        ownerUid: uid, vehicleId, type: 'fuel', date: new Date('2024-02-07'),
        mileage: 120700, liters: 5, cost: 40, fullTank: true, createdAt: serverTimestamp(),
      }), denied);
      await assert.rejects(recordFuel(second.db, secondUser.uid, vehicleId, { ...fullTank, expenseId: newFuelId(second.db) }), denied);
    });

    await context.test('Création, mise à jour, suppression et isolation des échéances', async () => {
      const id = newDeadlineId(first.db);
      const uid = firstUser.uid;
      const values = { vehicleId, kind: 'insurance', label: 'Assurance', date: parseDate('2028-06-01'), leadDays: 7 };
      await writeDeadline(first.db, uid, id, values, false);
      await writeDeadline(first.db, uid, id, { ...values, leadDays: 14 }, true);
      assert.deepEqual(await listDeadlines(first.db, uid), [{ id, ...values, leadDays: 14 }]);
      await assert.rejects(listDeadlines(second.db, uid), denied);
      await assert.rejects(deleteDeadline(second.db, id), denied);
      await assert.rejects(writeDeadline(second.db, secondUser.uid, newDeadlineId(second.db), values, false), denied);
      await deleteDeadline(first.db, id);
      await deleteDeadline(first.db, id);
      assert.deepEqual(await listDeadlines(first.db, uid), []);
    });

    await context.test('Archivage du véhicule et refus du catalogue après déconnexion', async () => {
      await deleteVehicle(first.db, vehicleId);
      await deleteVehicle(first.db, vehicleId);
      assert.equal((await loadTracking(first.db, firstUser.uid, vehicleId)).logs.length, 5);
      await assert.rejects(recordMileage(first.db, firstUser.uid, vehicleId, {
        date: parseDate('2024-02-01'), mileage: 122000,
      }));
      vehicleId = null;
      assert.deepEqual(await listVehicles(first.db, firstUser.uid), []);
      await signOut(first.auth);
      await assert.rejects(getDocs(collection(first.db, 'carModels')), denied);
      await signInWithEmailAndPassword(first.auth, firstEmail, password);
    });
  } finally {
    if (vehicleId && first.auth.currentUser) await deleteVehicle(first.db, vehicleId).catch(() => {});
    if (first.auth.currentUser) await deleteUser(first.auth.currentUser).catch(() => {});
    if (second.auth.currentUser) await deleteUser(second.auth.currentUser).catch(() => {});
    await Promise.all([deleteApp(first.app), deleteApp(second.app)]);
  }
});
