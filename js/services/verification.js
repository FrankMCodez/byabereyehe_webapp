/**
 * Identity / business verification for organizers, business owners, drivers
 * and car providers. The applicant submits documents (DEMO: only the file
 * name is kept, nothing is uploaded); a System Admin approves, and the role
 * badge then shows "Verified".
 * BACKEND TODO: document upload to private storage + KYC checks.
 */
import { submitForApproval, latestApproval, withdrawApproval } from './approvals.js';
import { getUser, updateUser } from './users.js';
import { logAction } from './audit.js';

export const DOCUMENT_TYPES = Object.freeze({
  organizer: ['National ID', 'Passport', 'Company registration (RDB)'],
  business: ['Company registration (RDB)', 'Trading licence', 'National ID of the owner'],
  driver: ['Driving licence', 'National ID', 'Police clearance'],
  provider: ['Company registration (RDB)', 'Vehicle insurance', 'Driving licences of drivers'],
});

/** { state: 'verified' | 'pending' | 'rejected' | 'none', reason, item } */
export async function verificationStatus(user) {
  const fresh = getUser(user.id) || user;
  if (fresh.verified) return { state: 'verified' };
  const item = await latestApproval('verification', user.id);
  if (!item || item.status === 'withdrawn') return { state: 'none' };
  if (item.status === 'pending') return { state: 'pending', item };
  if (item.status === 'rejected') return { state: 'rejected', reason: item.reason, item };
  return { state: 'none' };
}

export async function submitVerification(user, { docType, fileName }) {
  const name = String(fileName || '').split(/[\\/]/).pop();
  if (!docType) throw new Error('Choose the document type.');
  if (!name) throw new Error('Choose a file to upload.');
  await withdrawApproval('verification', user.id);
  const item = await submitForApproval({ type: 'verification', subjectId: user.id, title: `${user.name} (${docType})`, submittedBy: user, data: { docType, fileName: name, role: user.role } });
  logAction(user, 'verification.submit', user.name, docType);
  return item;
}

/** Called by the approvals service. */
export async function applyDecision(item) {
  if (item.status === 'approved') updateUser(item.subjectId, { verified: true });
}
