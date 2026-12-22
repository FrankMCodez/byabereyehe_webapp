/**
 * Payouts to business owners, organizers, drivers and car providers.
 * DEMO: no money moves. BACKEND TODO: MoMo / Airtel disbursement API.
 */
import { storage } from '../core/storage.js';
import { notify } from './notifications.js';
import { logAction } from './audit.js';

const KEY = 'payouts';

export const PAYOUT_METHODS = Object.freeze(['MTN MoMo', 'Airtel Money', 'Bank transfer']);

function all() {
  const list = storage.get(KEY, []);
  return Array.isArray(list) ? list : [];
}

export async function listPayouts({ userId = '', status = '' } = {}) {
  return all().filter((p) => (!userId || p.userId === userId) && (!status || p.status === status));
}

export async function requestPayout(user, { amount, method }) {
  const value = Number(amount);
  if (!(value > 0)) throw new Error('Enter an amount above zero.');
  if (!PAYOUT_METHODS.includes(method)) throw new Error('Choose a payout method.');
  const payout = { id: `po-${Date.now().toString(36)}`, userId: user.id, userName: user.name, role: user.role, amount: value, method, status: 'requested', createdAt: new Date().toISOString() };
  storage.set(KEY, [payout, ...all()]);
  notify({ to: 'role:superadmin', type: 'finance', title: 'Payout requested', body: `${user.name} · RWF ${value.toLocaleString('en-US')} via ${method}` });
  return payout;
}

export async function markPayoutSent(id, by) {
  const list = all();
  const payout = list.find((p) => p.id === id);
  if (!payout) throw new Error('Payout not found.');
  storage.set(KEY, list.map((p) => (p.id === id ? { ...p, status: 'sent', sentAt: new Date().toISOString(), sentBy: by.id } : p)));
  logAction(by, 'payout.send', payout.userName, `RWF ${payout.amount}`);
  notify({ to: payout.userId, type: 'success', title: 'Payout sent', body: `RWF ${payout.amount.toLocaleString('en-US')} via ${payout.method} (demo — no money moved).` });
}
