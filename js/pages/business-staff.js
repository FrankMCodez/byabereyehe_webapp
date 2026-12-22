/**
 * Business owner: invite staff with limited permissions (DEMO: no SMS is sent,
 * staff can't sign in yet).
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { STAFF_ROLES, STAFF_PERMISSIONS } from '../data/business.js';
import { listStaff, inviteStaff, removeStaff } from '../services/business.js';
import { field, validateForm, rules, clearErrors } from '../components/form-field.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

let user;

async function drawList() {
  const staff = await listStaff(user.id);
  render($('#staff-list'), staff.length ? html`<ul class="link-list">${staff.map((m) => html`
    <li><span><b>${m.name}</b><span class="small">${STAFF_ROLES.find((r) => r.value === m.role).label} · ${m.contact}</span><span class="small">Can: ${m.permissions.map((p) => STAFF_PERMISSIONS[p]).join(', ')}</span></span>
      <span class="row">${statusPill('pending', 'Invited')}
        <button type="button" class="btn btn-outline btn-sm" data-action="resend" data-name="${m.name}">Resend</button>
        <button type="button" class="btn btn-outline btn-sm" data-action="remove" data-id="${m.id}" data-name="${m.name}">Remove</button></span></li>`)}</ul>`
    : emptyState({ title: 'No staff yet', text: 'Invite door staff so they can check guests in without your password.' }));
}

function permissionBoxes(role) {
  const preset = STAFF_ROLES.find((r) => r.value === role).permissions;
  return html`<fieldset class="form-field"><legend>What they can do</legend><div class="check-grid">
    ${Object.entries(STAFF_PERMISSIONS).map(([k, label]) => field({ name: `perm_${k}`, label, type: 'checkbox', value: preset.includes(k) }))}
  </div><span class="field-error" id="err-perm_checkin" hidden></span></fieldset>`;
}

async function main() {
  const ctx = initShell('business/staff');
  if (!ctx) return;
  user = ctx.user;
  render($('#page-root'), html`
    <div class="dash-cols">
      <section class="panel" aria-labelledby="team-title"><h2 id="team-title">Your team</h2><div id="staff-list"></div></section>
      <section class="panel" aria-labelledby="inv-title">
        <h2 id="inv-title">Invite someone</h2>
        <form class="form" id="staff-form" novalidate>
          ${field({ name: 'name', label: 'Name', required: true, autocomplete: 'off' })}
          ${field({ name: 'contact', label: 'Mobile number', type: 'tel', required: true, inputmode: 'tel', hint: 'They get an SMS invite (demo: not sent).' })}
          ${field({ name: 'role', label: 'Role', type: 'select', value: 'door', options: STAFF_ROLES.map((r) => ({ value: r.value, label: r.label })) })}
          <div id="perm-boxes">${permissionBoxes('door')}</div>
          <button type="submit" class="btn btn-amber">Send invite</button>
        </form>
      </section>
    </div>`);
  drawList();
  const root = $('#page-root');
  root.addEventListener('change', (e) => { if (e.target.name === 'role') render($('#perm-boxes'), permissionBoxes(e.target.value)); });
  $('#staff-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const perms = (d) => Object.keys(STAFF_PERMISSIONS).filter((k) => d[`perm_${k}`]);
    const data = validateForm(form, { name: [rules.required(), rules.minLength(2)], contact: [rules.required(), rules.phoneRW()], perm_checkin: [(v, d) => (perms(d).length ? '' : 'Choose at least one permission.')] });
    if (!data) return;
    try {
      await inviteStaff(user, { name: data.name, contact: data.contact.replace(/\s/g, ''), role: data.role, permissions: perms(data) });
      form.reset(); clearErrors(form); render($('#perm-boxes'), permissionBoxes('door'));
      toast(`Invite saved for ${data.name} (demo — no SMS sent)`);
      drawList();
    } catch (err) { toast(err.message); }
  });
  onAction(root, {
    resend(btn) { toast(`Invite resent to ${btn.dataset.name} (demo)`); },
    async remove(btn) {
      if (!await confirmAction({ title: `Remove ${btn.dataset.name}?`, message: 'They lose access to your venue straight away.', confirmLabel: 'Remove', danger: true })) return;
      await removeStaff(user, btn.dataset.id); toast(`${btn.dataset.name} removed`); drawList();
    },
  });
}

main();
