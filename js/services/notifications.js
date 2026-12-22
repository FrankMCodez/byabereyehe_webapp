/**
 * Per-user notification centre. Send to one user (`to: userId`) or to every
 * user with a role (`to: 'role:admin'`). Read state is tracked per user.
 * DEMO: stored on this device. BACKEND TODO: notifications API + push/SMS.
 */
import { storage } from '../core/storage.js';

const KEY = 'notifications';

function all() {
  const list = storage.get(KEY, []);
  return Array.isArray(list) ? list : [];
}

function save(list) {
  storage.set(KEY, list.slice(0, 300));
}

function isFor(n, user) {
  return n.to === user.id || n.to === `role:${user.role}`;
}

export function notify({ to, title, body = '', href = '', type = 'info' }) {
  const n = {
    id: `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    to, title, body, href, type,
    createdAt: new Date().toISOString(),
    readBy: [],
  };
  save([n, ...all()]);
  return n;
}

export function listFor(user) {
  if (!user) return [];
  return all().filter((n) => isFor(n, user)).map((n) => ({ ...n, read: n.readBy.includes(user.id) }));
}

export function unreadCount(user) {
  return listFor(user).filter((n) => !n.read).length;
}

export function markRead(user, id) {
  save(all().map((n) => (n.id === id && !n.readBy.includes(user.id) ? { ...n, readBy: [...n.readBy, user.id] } : n)));
}

export function markAllRead(user) {
  save(all().map((n) => (isFor(n, user) && !n.readBy.includes(user.id) ? { ...n, readBy: [...n.readBy, user.id] } : n)));
}

/** First sign-in: give each demo account a welcome message. */
export function ensureWelcome(user) {
  if (all().some((n) => n.to === user.id && n.type === 'welcome')) return;
  notify({
    to: user.id,
    type: 'welcome',
    title: `Murakaza neza, ${user.firstName}!`,
    body: 'Welcome to Byabereyehe. This is a demo account — actions here create demo data only.',
  });
}
