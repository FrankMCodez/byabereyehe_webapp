/**
 * Settings sections shared by several roles: verification documents, payout
 * details and team members. Pass them in renderSettings(role, { extraSections }).
 */
import { html, render, onAction, $ } from '../../core/dom.js';
import { saveSection } from '../../services/settings.js';
import { verificationStatus, submitVerification, DOCUMENT_TYPES } from '../../services/verification.js';
import { PAYOUT_METHODS } from '../../services/payouts.js';
import { listStaff, inviteStaff, removeStaff } from '../../services/business.js';
import { STAFF_ROLES, STAFF_PERMISSIONS } from '../../data/business.js';
import { field, rules } from '../../components/form-field.js';
import { statusPill } from '../../components/status-pill.js';
import { emptyState } from '../../components/empty-state.js';
import { confirmAction } from '../../components/modal.js';
import { toast } from '../../components/toast.js';

const STATE_TEXT = {
  verified: () => html`<p>${statusPill('verified')} Your account is verified. The badge shows on your profile and listings.</p>`,
  pending: (s) => html`<p>${statusPill('pending', 'Being reviewed')} We're checking <b>${s.item.data.fileName}</b> (${s.item.data.docType}). You'll get a notification.</p>`,
  rejected: (s) => html`<p>${statusPill('rejected')} Not approved: ${s.reason}. Upload a new document below.</p>`,
  none: () => html`<p>${statusPill('unverified', 'Not verified yet')} Verified accounts get a badge and can publish faster.</p>`,
};

/** Verification documents (mock upload: only the file name is kept). */
export function verificationSection(role) {
  return {
    id: 'verification', title: 'Verification', icon: '🪪',
    fields: () => [
      html`<div id="verification-state" aria-live="polite"><p class="small">Checking…</p></div>`,
      field({ name: 'docType', label: 'Document', type: 'select', value: DOCUMENT_TYPES[role][0], options: DOCUMENT_TYPES[role].map((d) => ({ value: d, label: d })) }),
      field({ name: 'file', label: 'Upload a photo or PDF', type: 'file', required: true, hint: 'Demo: the file stays on your phone — only its name is sent for review.' }),
    ],
    rules: { file: [rules.required('Choose a file to upload.')] },
    saveLabel: 'Submit for review',
    toast: 'Sent for review — an admin will check it',
    save: async (u, data, form) => {
      await submitVerification(u, { docType: data.docType, fileName: data.file });
      form.reset();
      drawVerification(u);
    },
  };
}

export async function drawVerification(user) {
  const el = document.getElementById('verification-state');
  if (!el) return;
  const s = await verificationStatus(user);
  render(el, STATE_TEXT[s.state](s));
}

/** Where payouts are sent. */
export function payoutSection() {
  return {
    id: 'payout', title: 'Payout details', icon: '💰',
    fields: (u, s) => {
      const p = s.payout || {};
      return [
        html`<p class="small">Where we send your earnings. Demo: no money moves.</p>`,
        field({ name: 'method', label: 'Method', type: 'radio', value: p.method || PAYOUT_METHODS[0], options: PAYOUT_METHODS.map((m) => ({ value: m, label: m })) }),
        field({ name: 'number', label: 'Mobile number or account number', value: p.number || '', required: true, inputmode: 'numeric', hint: 'MoMo / Airtel: 078… or 073…; bank: your account number.' }),
        field({ name: 'accountName', label: 'Name on the account', value: p.accountName || u.name, required: true }),
      ];
    },
    rules: {
      number: [rules.required(), (v, d) => (d.method === 'Bank transfer' ? (/^\d{8,20}$/.test(v.replace(/\s/g, '')) ? '' : 'Enter the account number (8–20 digits).') : rules.phoneRW()(v))],
      accountName: [rules.required(), rules.minLength(3)],
    },
    save: (u, data) => saveSection(u.id, 'payout', data),
  };
}

/** Team members (used as "Team members" for organizers; business owners have a Staff page). */
export function teamSection() {
  return {
    id: 'team', title: 'Team members', icon: '👥',
    fields: () => [
      html`<div id="team-list"></div><h3 class="sub-title">Invite someone</h3>`,
      field({ name: 'name', label: 'Name', required: true, autocomplete: 'off' }),
      field({ name: 'contact', label: 'Mobile number', type: 'tel', required: true, inputmode: 'tel' }),
      field({ name: 'role', label: 'Role', type: 'select', value: 'door', options: STAFF_ROLES.map((r) => ({ value: r.value, label: r.label })) }),
    ],
    rules: { name: [rules.required(), rules.minLength(2)], contact: [rules.required(), rules.phoneRW()] },
    saveLabel: 'Send invite (demo)',
    toast: 'Invite saved (demo — no SMS sent)',
    save: async (u, data, form) => {
      const role = STAFF_ROLES.find((r) => r.value === data.role);
      await inviteStaff(u, { ...data, permissions: role.permissions });
      form.reset();
      drawTeam(u);
    },
  };
}

export async function drawTeam(user) {
  const el = document.getElementById('team-list');
  if (!el) return;
  const staff = await listStaff(user.id);
  render(el, staff.length ? html`<ul class="link-list">${staff.map((m) => html`
    <li><span><b>${m.name}</b><span class="small">${STAFF_ROLES.find((r) => r.value === m.role).label} · ${m.contact} · ${m.permissions.map((p) => STAFF_PERMISSIONS[p]).join(', ')}</span></span>
      <span class="row">${statusPill('pending', 'Invited')}<button type="button" class="btn btn-outline btn-sm" data-action="remove-member" data-id="${m.id}" data-name="${m.name}">Remove</button></span></li>`)}</ul>`
    : emptyState({ title: 'No team members yet', text: 'Invite door staff to help check guests in.' }));
}

export function bindTeamActions(user) {
  onAction($('#settings-root'), {
    async 'remove-member'(btn) {
      if (!await confirmAction({ title: `Remove ${btn.dataset.name}?`, message: 'They lose access straight away.', confirmLabel: 'Remove', danger: true })) return;
      await removeStaff(user, btn.dataset.id);
      toast(`${btn.dataset.name} removed`);
      drawTeam(user);
    },
  });
}
