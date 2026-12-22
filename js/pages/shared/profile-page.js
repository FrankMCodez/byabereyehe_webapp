/**
 * Profile page shared by every role. Roles can add rows with `extraRows(user)`.
 */
import { initShell } from '../../components/dashboard-shell.js';
import { html, render, $ } from '../../core/dom.js';
import { url } from '../../core/router.js';
import { ROLES } from '../../core/access.js';
import { shortDate } from '../../core/format.js';
import { getSettings } from '../../services/settings.js';
import { statusPill } from '../../components/status-pill.js';

export async function renderProfile(role, { extraRows } = {}) {
  const ctx = initShell(`${role}/profile`);
  if (!ctx) return;
  const { user } = ctx;
  const profile = { ...user, ...(getSettings(user.id).profile || {}) };
  const rows = [
    ['Role', ROLES[role].label],
    ['Email', profile.email],
    ['Phone', profile.phone],
    ['Area', profile.area],
    ['Member since', `${shortDate(user.joined)} ${user.joined.slice(0, 4)}`],
    ...(extraRows ? await extraRows(user) : []),
  ];
  render($('#profile-root'), html`
    <section class="profile-card panel">
      <span class="avatar avatar-lg" aria-hidden="true">${user.initials}</span>
      <div>
        <h2 class="profile-name">${profile.name}</h2>
        <p class="profile-meta">${ROLES[role].icon} ${ROLES[role].label} · ${user.verified ? statusPill('verified') : statusPill('unverified', 'Not verified yet')}</p>
        ${profile.about ? html`<p>${profile.about}</p>` : ''}
        <a class="btn btn-outline btn-sm" href="${url(`${role}/settings`)}#profile">Edit profile</a>
      </div>
    </section>
    <section class="panel" aria-labelledby="details-title">
      <h2 id="details-title">Details</h2>
      <dl class="detail-list">${rows.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v || '—'}</dd></div>`)}</dl>
      <p class="small">Demo account — details are fictional.</p>
    </section>`);
}
