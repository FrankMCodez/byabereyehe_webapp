/**
 * "Switch role (demo)" control, shared by the public header and the dashboard
 * shell. Signs in as that role's demo account and opens its dashboard.
 */
import { html, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { ROLES, ROLE_KEYS, homeRoute } from '../core/access.js';
import { switchToRole } from '../services/auth.js';
import { toast } from './toast.js';

export function roleSwitcher(user, id = 'role-switch') {
  return html`
    <label class="role-picker" for="${id}">
      <span class="role-picker-label">Switch role <span class="demo-tag">Demo</span></span>
      <select id="${id}" data-role-switch>
        ${user ? '' : html`<option value="" selected>Choose a role…</option>`}
        ${ROLE_KEYS.map((r) => html`<option value="${r}"${user && user.role === r ? html` selected` : ''}>${ROLES[r].icon} ${ROLES[r].label}</option>`)}
      </select>
    </label>`;
}

export function bindRoleSwitcher(root) {
  const select = $('[data-role-switch]', root);
  if (!select) return;
  select.addEventListener('change', () => {
    if (!select.value) return;
    try {
      switchToRole(select.value);
      window.location.href = url(homeRoute(select.value));
    } catch (e) {
      toast(e.message);
    }
  });
}
