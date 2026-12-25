import { collection, doc, getDocs, query, runTransaction, serverTimestamp, Timestamp, where } from 'firebase/firestore/lite';
import { trackingError } from './tracking.js';

export function newDeadlineId(db) {
  return doc(collection(db, 'deadlines')).id;
}

export async function listDeadlines(db, uid) {
  const result = await getDocs(query(collection(db, 'deadlines'), where('ownerUid', '==', uid)));
  return result.docs.map((document) => {
    const { vehicleId, kind, label, date, leadDays } = document.data();
    return { id: document.id, vehicleId, kind, label, date: date.toMillis(), leadDays };
  }).sort((a, b) => a.date - b.date || a.label.localeCompare(b.label, 'fr'));
}

export async function writeDeadline(db, uid, id, { vehicleId, kind, label, date, leadDays }, editing) {
  const deadlineRef = doc(db, 'deadlines', id);
  await runTransaction(db, async (transaction) => {
    const existing = (await transaction.get(deadlineRef)).data();
    if ((!existing && editing) || (existing && (existing.vehicleId !== vehicleId || existing.ownerUid !== uid))) {
      throw trackingError('Cette échéance est indisponible.');
    }
    const values = { kind, label, date: Timestamp.fromMillis(date), leadDays, updatedAt: serverTimestamp() };
    if (existing) transaction.update(deadlineRef, values);
    else transaction.set(deadlineRef, { ...values, ownerUid: uid, vehicleId, createdAt: serverTimestamp() });
  });
}

export async function deleteDeadline(db, id) {
  const reference = doc(db, 'deadlines', id);
  await runTransaction(db, async (transaction) => {
    if ((await transaction.get(reference)).exists()) transaction.delete(reference);
  });
}
