import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore/lite';

const cloudConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST?.trim();
const projectId = emulatorHost ? 'demo-autocare' : cloudConfig.projectId;
const config = emulatorHost
  ? { apiKey: 'demo-autocare-api-key', projectId }
  : cloudConfig;

export const firebaseConfigured = Boolean(config.apiKey && config.projectId
  && (emulatorHost || (config.authDomain && config.appId)));

let firebase;

export function getFirebase() {
  if (firebase) return firebase;
  if (!firebaseConfigured) throw new Error('Configuration Firebase manquante.');

  const app = getApps().length ? getApp() : initializeApp(config);
  let auth;
  try {
    // Firebase conserve la session sur le téléphone via AsyncStorage.
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch (error) {
    if (error.code !== 'auth/already-initialized') throw error;
    auth = getAuth(app);
  }

  const db = getFirestore(app);
  if (emulatorHost) {
    if (!auth.emulatorConfig) connectAuthEmulator(auth, `http://${emulatorHost}:9099`);
    connectFirestoreEmulator(db, emulatorHost, 8080);
  }

  firebase = { auth, db, projectId, emulatorHost };
  return firebase;
}
