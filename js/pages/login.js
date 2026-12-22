/**
 * Demo sign-in: pick one of the seeded demo accounts (one per role).
 * ?next=<path> returns to the page that asked for sign-in, if that role may open it.
 */
import { initPage } from '../app.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url, param, isInternalPath } from '../core/router.js';
import { ROLES, homeRoute } from '../core/access.js';
import { listUsers } from '../services/users.js';
import { currentUser, signIn, signOut } from '../services/auth.js';
import { statusPill } from '../components/status-pill.js';
import { toast } from '../components/toast.js';

function draw() {
  const me = currentUser();
  render($('#login-root'), html`
    ${me ? html`
      <div class="notice mb-2">
        Signed in as <b>${me.name}</b> (${ROLES[me.role].label}).
        <a class="btn btn-amber btn-sm" href="${url(homeRoute(me.role))}">Go to my dashboard</a>
        <button type="button" class="btn btn-outline btn-sm" data-action="sign-out">Sign out</button>
      </div>` : ''}
    <div class="account-grid">
      ${listUsers().map((u) => html`
        <article class="panel account-card${u.status === 'suspended' ? ' is-suspended' : ''}">
          <div class="account-head">
            <span class="avatar" aria-hidden="true">${u.initials}</span>
            <div>
              <h2 class="account-name">${u.name}</h2>
              <span class="role-badge"><span aria-hidden="true">${ROLES[u.role].icon}</span> ${ROLES[u.role].label}</span>
            </div>
          </div>
          <p class="small">${ROLES[u.role].summary}</p>
          <p class="account-status">${u.status === 'suspended' ? statusPill('suspended') : u.verified ? statusPill('verified') : statusPill('unverified', 'Not verified yet')}</p>
          <button type="button" class="btn btn-amber btn-block" data-action="sign-in" data-id="${u.id}"${u.status === 'suspended' ? html` disabled` : ''}>Sign in as ${u.firstName}</button>
        </article>`)}
    </div>`);
}

async function main() {
  if (!initPage('login')) return;
  draw();
  onAction($('#login-root'), {
    'sign-in'(el) {
      try {
        const user = signIn(el.dataset.id);
        const next = param('next');
        toast(`Signed in as ${user.name}`);
        window.location.href = next && isInternalPath(next) ? next : url(homeRoute(user.role));
      } catch (e) {
        toast(e.message);
      }
    },
    'sign-out'() { signOut(); window.location.href = url('home'); },
  });
}

main();
