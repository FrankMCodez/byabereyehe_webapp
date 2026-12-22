/**
 * Approvals queue shared by all roles: organizers submit events, owners submit
 * venues, drivers / providers / organizers submit verification documents.
 * System admins (and super admins) decide. Each decision notifies the
 * applicant, is written to the audit log, and is applied by the service that
 * owns that type (e.g. publishing an approved event into discovery).
 * DEMO: stored on this device. BACKEND TODO: moderation API.
 */
import { storage } from '../core/storage.js';
import { notify } from './notifications.js';
import { logAction } from './audit.js';

const KEY = 'approvals';

/** The service that applies a decision for each type (loaded on demand to avoid import cycles). */
const APPLIERS = {
  event: () => import('./organizer.js'),
  venue: () => import('./venues.js'),
  verification: () => import('./verification.js'),
};

export const APPROVAL_TYPES = Object.freeze({
  event: 'Event',
  venue: 'Venue',
  verification: 'Verification',
});

function all() {
  const list = storage.get(KEY, []);
  return Array.isArray(list) ? list : [];
}

export async function submitForApproval({ type, subjectId, title, submittedBy, data = {} }) {
  if (!APPROVAL_TYPES[type]) throw new Error(`Unknown approval type: ${type}`);
  const existing = all().find((a) => a.type === type && a.subjectId === subjectId && a.status === 'pending');
  if (existing) return existing;
  const item = {
    id: `ap-${Date.now().toString(36)}`,
    type, subjectId, title, data,
    submittedBy: submittedBy.id,
    submittedByName: submittedBy.name,
    submittedAt: new Date().toISOString(),
    status: 'pending',
  };
  storage.set(KEY, [item, ...all()]);
  notify({ to: 'role:admin', type: 'approval', title: `New ${APPROVAL_TYPES[type].toLowerCase()} to review`, body: `${title} — from ${submittedBy.name}` });
  return item;
}

export async function listApprovals({ status = '', type = '', submittedBy = '' } = {}) {
  return all().filter((a) => (!status || a.status === status) && (!type || a.type === type) && (!submittedBy || a.submittedBy === submittedBy));
}

export async function decide(id, { approve, reason = '', by }) {
  const list = all();
  const item = list.find((a) => a.id === id);
  if (!item) throw new Error('That request no longer exists.');
  if (!approve && !reason.trim()) throw new Error('Give a reason for rejecting.');
  const decided = { ...item, status: approve ? 'approved' : 'rejected', reason: reason.trim(), decidedBy: by.id, decidedByName: by.name, decidedAt: new Date().toISOString() };
  storage.set(KEY, list.map((a) => (a.id === id ? decided : a)));
  logAction(by, approve ? 'approval.approve' : 'approval.reject', `${APPROVAL_TYPES[item.type]}: ${item.title}`, reason);
  notify({
    to: item.submittedBy,
    type: approve ? 'success' : 'warning',
    title: `${APPROVAL_TYPES[item.type]} ${approve ? 'approved' : 'rejected'}: ${item.title}`,
    body: approve ? 'It is now live on Byabereyehe.' : `Reason: ${reason.trim()}`,
  });
  const service = await APPLIERS[item.type]();
  await service.applyDecision(decided);
  return decided;
}

/** The applicant takes a pending request back (e.g. to edit an event). */
export async function withdrawApproval(type, subjectId) {
  storage.set(KEY, all().map((a) => (a.type === type && a.subjectId === subjectId && a.status === 'pending' ? { ...a, status: 'withdrawn' } : a)));
}

/** Latest request for a subject, in any state (or null). */
export async function latestApproval(type, subjectId) {
  return all().find((a) => a.type === type && a.subjectId === subjectId) || null;
}
