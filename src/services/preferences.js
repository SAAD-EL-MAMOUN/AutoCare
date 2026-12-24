import AsyncStorage from '@react-native-async-storage/async-storage';

const selectionKey = (uid) => `@autocare/selected-vehicle/${uid}`;

export async function readSelectedVehicle(uid) {
  try {
    return await AsyncStorage.getItem(selectionKey(uid));
  } catch {
    return null;
  }
}

export async function writeSelectedVehicle(uid, id) {
  try {
    await AsyncStorage.setItem(selectionKey(uid), id);
  } catch {
    // La sélection reste active dans Redux si le stockage local est indisponible.
  }
}
