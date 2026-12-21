import * as SecureStore from 'expo-secure-store';
import { get, set, remove } from './storage';

// Stockage sécurisé (Keychain / Keystore). Sur le web, SecureStore n'existe pas :
// on retombe alors sur le stockage normal pour que l'application reste testable.
let secureOk = null;

async function isSecureAvailable() {
  if (secureOk !== null) return secureOk;
  try {
    secureOk = await SecureStore.isAvailableAsync();
  } catch {
    secureOk = false;
  }
  return secureOk;
}

export async function getSecure(key, fallback = null) {
  try {
    if (!(await isSecureAvailable())) return get(key, fallback);
    const raw = await SecureStore.getItemAsync(key);
    return raw === null || raw === undefined ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function setSecure(key, value) {
  try {
    if (!(await isSecureAvailable())) return set(key, value);
    await SecureStore.setItemAsync(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export async function removeSecure(key) {
  try {
    if (!(await isSecureAvailable())) return remove(key);
    await SecureStore.deleteItemAsync(key);
    return true;
  } catch {
    return false;
  }
}
