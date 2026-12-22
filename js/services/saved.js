/**
 * Saved events for the current visitor, kept on this device.
 * When accounts exist, sync this list to the user's profile.
 */
import { storage } from '../core/storage.js';

const KEY = 'saved';

export function listSavedIds() {
  const ids = storage.get(KEY, []);
  return Array.isArray(ids) ? ids.map(Number) : [];
}

export function isSaved(id) {
  return listSavedIds().includes(Number(id));
}

/** Toggle and return the new state (true = now saved). */
export function toggleSaved(id) {
  const ids = listSavedIds();
  const n = Number(id);
  const next = ids.includes(n) ? ids.filter((x) => x !== n) : [...ids, n];
  storage.set(KEY, next);
  return next.includes(n);
}

export function savedCount() {
  return listSavedIds().length;
}
