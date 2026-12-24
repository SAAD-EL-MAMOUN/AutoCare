import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore/lite';

export async function ensureProfile(db, user) {
  const reference = doc(db, 'users', user.uid);
  if ((await getDoc(reference)).exists()) return;

  try {
    await setDoc(reference, { email: user.email, createdAt: serverTimestamp() });
  } catch (error) {
    // Un autre appareil peut avoir créé le profil après la première lecture.
    if (error.code !== 'permission-denied' || !(await getDoc(reference)).exists()) throw error;
  }
}
