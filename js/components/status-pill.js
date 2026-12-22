/** Coloured status labels used across dashboards and tables. */
import { html } from '../core/dom.js';

const TONES = {
  approved: 'ok', live: 'ok', active: 'ok', verified: 'ok', confirmed: 'ok', completed: 'ok', sent: 'ok', online: 'ok', resolved: 'ok', 'checked-in': 'ok',
  pending: 'warn', 'awaiting-payment': 'warn', requested: 'warn', submitted: 'warn', expiring: 'warn', open: 'warn', unverified: 'warn',
  rejected: 'danger', cancelled: 'danger', suspended: 'danger', expired: 'danger', declined: 'danger', 'no-show': 'danger', sos: 'danger',
  draft: 'muted', past: 'muted', offline: 'muted', closed: 'muted',
};

const LABELS = { 'awaiting-payment': 'Awaiting payment', 'checked-in': 'Checked in', 'no-show': 'No-show', sos: 'SOS' };

export function statusPill(status, label) {
  const key = String(status || '').toLowerCase();
  const text = label || LABELS[key] || key.charAt(0).toUpperCase() + key.slice(1);
  return html`<span class="status-pill tone-${TONES[key] || 'info'}">${text}</span>`;
}
