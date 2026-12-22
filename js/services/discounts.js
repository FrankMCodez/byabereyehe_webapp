/**
 * Discount codes created by organizers, applied at ticket checkout.
 * DEMO: stored on this device. BACKEND TODO: /promotions/codes API.
 */
import { DEMO_DISCOUNT_CODES } from '../data/organizer.js';
import { storage } from '../core/storage.js';
import { logAction } from './audit.js';

const KEY = 'discountCodes';
export const CODE_PATTERN = /^[A-Z0-9]{4,12}$/;

function all() {
  const list = storage.get(KEY);
  return Array.isArray(list) ? list : DEMO_DISCOUNT_CODES.map((c) => ({ ...c }));
}

function save(list) {
  storage.set(KEY, list);
}

export async function listCodes(ownerId) {
  return all().filter((c) => c.ownerId === ownerId);
}

export async function createCode(user, { code, percent, eventId, maxUses }) {
  const value = String(code || '').trim().toUpperCase();
  if (!CODE_PATTERN.test(value)) throw new Error('Use 4–12 letters or numbers, no spaces.');
  if (all().some((c) => c.code === value)) throw new Error('That code already exists. Pick another.');
  const pct = Number(percent);
  if (!(pct >= 5 && pct <= 90)) throw new Error('Choose a discount between 5% and 90%.');
  const item = { id: `dc-${Date.now().toString(36)}`, ownerId: user.id, code: value, percent: pct, eventId: eventId ? Number(eventId) : null, maxUses: Number(maxUses) || 0, uses: 0, active: true };
  save([item, ...all()]);
  logAction(user, 'discount.create', value, `${pct}%`);
  return item;
}

export async function setCodeActive(user, id, active) {
  save(all().map((c) => (c.id === id && c.ownerId === user.id ? { ...c, active } : c)));
}

export async function deleteCode(user, id) {
  save(all().filter((c) => !(c.id === id && c.ownerId === user.id)));
}

/** The code if it can be used for this event right now, else null. */
export function findValidCode(event, code) {
  const value = String(code || '').trim().toUpperCase();
  if (!value || !event || !event.ownerId) return null;
  const item = all().find((c) => c.code === value);
  if (!item || !item.active || item.ownerId !== event.ownerId) return null;
  if (item.eventId && item.eventId !== event.id) return null;
  if (item.maxUses && item.uses >= item.maxUses) return null;
  return item;
}

export function markCodeUsed(id) {
  save(all().map((c) => (c.id === id ? { ...c, uses: c.uses + 1 } : c)));
}
