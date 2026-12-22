/**
 * Audit log: who did what, when. Every admin / super-admin action calls log().
 * DEMO: stored on this device. BACKEND TODO: append-only server audit trail.
 */
import { storage } from '../core/storage.js';

const KEY = 'audit';

function all() {
  const list = storage.get(KEY, []);
  return Array.isArray(list) ? list : [];
}

export function logAction(actor, action, target = '', details = '') {
  const entry = {
    id: `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    at: new Date().toISOString(),
    actorId: actor ? actor.id : 'system',
    actorName: actor ? actor.name : 'System',
    role: actor ? actor.role : 'system',
    action, target, details,
  };
  storage.set(KEY, [entry, ...all()].slice(0, 1000));
  return entry;
}

export async function listAudit({ actorId = '', action = '', q = '' } = {}) {
  const needle = q.toLowerCase();
  return all().filter((e) =>
    (!actorId || e.actorId === actorId)
    && (!action || e.action === action)
    && (!needle || `${e.actorName} ${e.action} ${e.target} ${e.details}`.toLowerCase().includes(needle)));
}
