/**
 * Paid promotion requests: organizers boost an event, owners sponsor a venue
 * listing. The fee comes from the platform config (Super Admin, step 6), who
 * approves the request. DEMO: no money moves.
 * BACKEND TODO: /promotions API with payment.
 */
import { storage } from '../core/storage.js';
import { getConfig } from './platform.js';
import { notify } from './notifications.js';
import { logAction } from './audit.js';

const KEY = 'sponsorRequests';
export const PROMO_WEEKS = Object.freeze([1, 2, 4]);

function all() {
  const list = storage.get(KEY, []);
  return Array.isArray(list) ? list : [];
}

/** Weekly price of a sponsored listing. */
export function weeklyFee() {
  return getConfig().commissions.sponsoredEvent;
}

export async function listPromotions(userId) {
  return all().filter((p) => p.userId === userId);
}

export async function requestPromotion(user, { kind, subjectId, title, weeks }) {
  const w = Number(weeks);
  if (!PROMO_WEEKS.includes(w)) throw new Error('Choose how long to run it.');
  if (!subjectId) throw new Error(kind === 'event' ? 'Choose an event.' : 'Choose a venue.');
  if (all().some((p) => p.subjectId === String(subjectId) && p.status === 'requested')) throw new Error('There is already a request waiting for this listing.');
  const item = { id: `pr-${Date.now().toString(36)}`, userId: user.id, userName: user.name, kind, subjectId: String(subjectId), title, weeks: w, fee: weeklyFee() * w, status: 'requested', createdAt: new Date().toISOString() };
  storage.set(KEY, [item, ...all()]);
  notify({ to: 'role:superadmin', type: 'finance', title: `Sponsored listing requested: ${title}`, body: `${user.name} · ${w} week${w > 1 ? 's' : ''}` });
  logAction(user, 'promotion.request', title, `${w} weeks`);
  return item;
}
