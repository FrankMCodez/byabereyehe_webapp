/**
 * Users service: demo accounts plus changes made in the app (role changes,
 * suspension, verification, profile edits), kept on this device.
 * BACKEND TODO: /users API. Functions are sync here because the route guard
 * needs the current user before the page renders; they become async later.
 */
import { DEMO_USERS } from '../data/users.js';
import { storage } from '../core/storage.js';

const KEY = 'userChanges';

function changes() {
  return storage.get(KEY, {}) || {};
}

export function initials(name) {
  return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

function build(seed) {
  const user = { status: 'active', ...seed, ...(changes()[seed.id] || {}) };
  return { ...user, initials: initials(user.name), firstName: user.name.split(' ')[0] };
}

export function listUsers() {
  return DEMO_USERS.map(build);
}

export function getUser(id) {
  const seed = DEMO_USERS.find((u) => u.id === id);
  return seed ? build(seed) : null;
}

export function usersWithRole(role) {
  return listUsers().filter((u) => u.role === role && u.status !== 'suspended');
}

export function updateUser(id, patch) {
  const all = changes();
  all[id] = { ...(all[id] || {}), ...patch };
  storage.set(KEY, all);
  return getUser(id);
}
