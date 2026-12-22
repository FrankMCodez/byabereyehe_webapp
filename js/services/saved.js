/**
 * Saved events and venues. Signed-in users keep their own list; guests keep
 * one on this device. BACKEND TODO: sync to the user's profile.
 */
import { storage } from '../core/storage.js';
import { currentUser } from './auth.js';

function key(kind) {
  const user = currentUser();
  const base = kind === 'venue' ? 'savedVenues' : 'saved';
  return user ? `${base}:${user.id}` : base;
}

function list(kind) {
  const ids = storage.get(key(kind), []);
  return Array.isArray(ids) ? ids : [];
}

function toggle(kind, id, normalise) {
  const ids = list(kind).map(normalise);
  const value = normalise(id);
  const next = ids.includes(value) ? ids.filter((x) => x !== value) : [...ids, value];
  storage.set(key(kind), next);
  return next.includes(value);
}

/* Events (numeric ids) */
export const listSavedIds = () => list('event').map(Number);
export const isSaved = (id) => listSavedIds().includes(Number(id));
export const toggleSaved = (id) => toggle('event', id, Number);
export const savedCount = () => listSavedIds().length;

/* Venues (string ids) */
export const listSavedVenueIds = () => list('venue').map(String);
export const isVenueSaved = (id) => listSavedVenueIds().includes(String(id));
export const toggleSavedVenue = (id) => toggle('venue', id, String);
