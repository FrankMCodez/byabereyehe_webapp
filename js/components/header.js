/**
 * Public site header: brand, season / theme switches, demo sign-in or the
 * signed-in user's dashboard link, the "Switch role (demo)" control, and the
 * main navigation.
 */
import { APP } from '../config.js';
import { ROUTES, url } from '../core/router.js';
import { html, render, onAction } from '../core/dom.js';
import { ROLES, homeRoute } from '../core/access.js';
import { getTheme, setTheme, getSeason, setSeason } from '../core/preferences.js';
import { currentUser, signOut } from '../services/auth.js';
import { isEnabled } from '../services/platform.js';
import { savedCount } from '../services/saved.js';
import { activeBookingCount } from '../services/bookings.js';
import { roleSwitcher, bindRoleSwitcher } from './role-switcher.js';
import { toast } from './toast.js';

const routeEnabled = (n) => !ROUTES[n].flag || isEnabled(ROUTES[n].flag);

const COUNTERS = {
  saved: savedCount,
  bookings: () => { const u = currentUser(); return u ? activeBookingCount(u.id) : 0; },
};

/** Signed-in General users get their own versions of the personal pages. */
const USER_AREA = { saved: 'user/saved', bookings: 'user/bookings', ride: 'user/rides' };

function navLink(name, current) {
  const route = ROUTES[name];
  const user = currentUser();
  const target = user && user.role === 'user' && USER_AREA[name] ? USER_AREA[name] : name;
  const counter = route.counter ? html`<span class="nav-count" data-counter="${route.counter}">${COUNTERS[route.counter]() || ''}</span>` : '';
  return html`<a href="${url(target)}"${current === name ? html` aria-current="page"` : ''}><span aria-hidden="true">${route.icon}</span>${route.title}${counter}</a>`;
}

export function switchGroup(label, attr, options, active) {
  return html`<div class="${attr}-switch" role="group" aria-label="${label}">
    ${options.map(([value, text]) => html`<button type="button" data-action="${attr}" data-value="${value}" class="${value === active ? 'active' : ''}" aria-pressed="${value === active ? 'true' : 'false'}">${text}</button>`)}
  </div>`;
}

export const SEASON_OPTIONS = [['normal', 'Normal'], ['festive', '🎄 Festive']];
export const THEME_OPTIONS = [['light', '☀️ Light'], ['dark', '🌙 Dark']];

export function markSwitch(root, group, value) {
  root.querySelectorAll(`[data-action="${group}"]`).forEach((b) => {
    const on = b.dataset.value === value;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

/** Theme / season button handlers shared with the dashboard shell. */
export const displayHandlers = (root) => ({
  theme(el) { setTheme(el.dataset.value); markSwitch(root, 'theme', el.dataset.value); },
  season(el) {
    setSeason(el.dataset.value);
    markSwitch(root, 'season', el.dataset.value);
    toast(el.dataset.value === 'festive' ? '🎄 Festive look — December in Kigali' : 'Normal look — everyday Kigali');
  },
});

function template(current) {
  const user = currentUser();
  const names = Object.keys(ROUTES);
  const visible = (nav) => names.filter((n) => ROUTES[n].nav === nav && routeEnabled(n));

  return html`
    ${APP.env === 'development' ? html`<div class="dev-banner">Demo build — sign-in, bookings, payments, rides and approvals are demo interactions.</div>` : ''}
    <div class="topbar-inner">
      <div class="brandrow">
        <a class="brand-link" href="${url('home')}" aria-label="${APP.name} home">
          <span class="logo-mark" aria-hidden="true">?</span>
          <span>
            <span class="brand-name">${APP.name}</span>
            <span class="brand-tag">by <b>Datanomics Technologies</b> · ${APP.tagline}</span>
          </span>
        </a>
        <div class="header-tools">
          ${switchGroup('Season look', 'season', SEASON_OPTIONS, getSeason())}
          ${switchGroup('Colour theme', 'theme', THEME_OPTIONS, getTheme())}
        </div>
      </div>
      <div class="account-row">
        ${user
          ? html`<a class="user-chip" href="${url(homeRoute(user.role))}"><span class="avatar avatar-sm" aria-hidden="true">${user.initials}</span><span><b>${user.firstName}</b> · ${ROLES[user.role].short}</span></a>
                 <a class="btn btn-amber btn-sm" href="${url(homeRoute(user.role))}">My dashboard</a>
                 <button type="button" class="btn btn-outline btn-sm" data-action="sign-out">Sign out</button>`
          : html`<a class="btn btn-amber btn-sm" href="${url('login')}">🔑 Sign in (demo)</a>`}
        ${APP.env === 'development' ? roleSwitcher(user, 'role-switch-public') : ''}
      </div>
      <nav class="site-nav" aria-label="Main">
        ${visible('primary').map((n) => navLink(n, current))}
        <span class="nav-sep" aria-hidden="true"></span>
        ${visible('personal').map((n) => navLink(n, current))}
      </nav>
    </div>
    <div class="imigongo slim" aria-hidden="true"></div>`;
}

function updateCounters(root) {
  root.querySelectorAll('[data-counter]').forEach((el) => {
    el.textContent = COUNTERS[el.dataset.counter]() || '';
  });
}

export function renderHeader(current) {
  const root = document.getElementById('site-header');
  if (!root) return;
  render(root, template(current));
  onAction(root, {
    ...displayHandlers(root),
    'sign-out'() {
      signOut();
      window.location.href = url('home');
    },
  });
  bindRoleSwitcher(root);
  window.addEventListener('app:storage', () => updateCounters(root));
}
