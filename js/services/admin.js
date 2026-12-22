/**
 * Admin service: verification queue and platform stats.
 * DEVELOPMENT: approvals are remembered on this device.
 * BACKEND TODO: moderation API with audit log.
 */
import { VERIFICATION_QUEUE, ADMIN_STATS } from '../data/admin.js';
import { storage } from '../core/storage.js';

const KEY = 'adminApproved';

function approvedIds() {
  const ids = storage.get(KEY, []);
  return Array.isArray(ids) ? ids : [];
}

export async function getQueue() {
  const done = approvedIds();
  return VERIFICATION_QUEUE.map((item) => ({ ...item, approved: done.includes(item.id) }));
}

export async function approve(id) {
  const done = approvedIds();
  if (!done.includes(id)) storage.set(KEY, [...done, id]);
}

export async function getStats() {
  const queue = await getQueue();
  return {
    pendingVenues: queue.filter((q) => q.type === 'venue' && !q.approved).length,
    pendingItems: queue.filter((q) => !q.approved).length,
    ...ADMIN_STATS,
  };
}
