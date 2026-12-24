import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { getFirebase } from './firebase';

export function watchSession(onChange) {
  return onAuthStateChanged(getFirebase().auth, (user) => {
    onChange(user ? { uid: user.uid, email: user.email } : null);
  });
}

export function signIn(email, password) {
  return signInWithEmailAndPassword(getFirebase().auth, email.trim(), password);
}

export function register(email, password) {
  return createUserWithEmailAndPassword(getFirebase().auth, email.trim(), password);
}

export function endSession() {
  return signOut(getFirebase().auth);
}
