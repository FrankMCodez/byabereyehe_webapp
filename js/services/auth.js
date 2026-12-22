/**
 * DEMO sign-in. Pick a demo account; the session is stored on this device.
 * BACKEND TODO: real authentication (password / OTP), server sessions.
 */
import { storage } from '../core/storage.js';
import { getUser, usersWithRole } from './users.js';
import { ensureWelcome } from './notifications.js';

const KEY = 'session';

export function currentUser() {
  const session = storage.get(KEY);
  if (!session) return null;
  const user = getUser(session.userId);
  if (!user || user.status === 'suspended') return null;
  return user;
}

export function signIn(userId) {
  const user = getUser(userId);
  if (!user) throw new Error('Unknown demo account.');
  if (user.status === 'suspended') throw new Error(`${user.name}'s account is suspended.`);
  storage.set(KEY, { userId, since: new Date().toISOString() });
  ensureWelcome(user);
  return user;
}

export function signOut() {
  storage.remove(KEY);
}

/** Demo role switcher: sign in as the first active demo account with that role. */
export function switchToRole(role) {
  const user = usersWithRole(role)[0];
  if (!user) throw new Error('No active demo account has that role.');
  return signIn(user.id);
}
