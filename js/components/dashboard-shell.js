/**
 * Dashboard shell shared by every role area:
 *   - top bar: brand, role badge, optional search, theme + season toggles,
 *     "Switch role (demo)", notifications bell with unread count, profile menu
 *   - sidebar navigation (desktop) and bottom tab bar + "More" (phone)
 *   - breadcrumbs and a Back button above the page title
 *
 * Page module usage:
 *   const ctx = initShell('driver/dashboard');      // null if access was denied
 *   if (ctx) { const { user } = ctx; ... }
 *
 * Page HTML provides: #shell-top, #shell-nav, #shell-crumbs, #main, #shell-tabs, #toast.
 */
import { APP } from '../config.js';
import { ROUTES, ROLE_NAV, tabsFor, url } from '../core/router.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { ROLES, canAccess, homeRoute } from '../core/access.js';
import { getTheme, getSeason } from '../core/preferences.js';
import { guardRoute, showFlash, routeEnabled } from '../app.js';
import { currentUser, signOut } from '../services/auth.js';
import { unreadCount } from '../services/notifications.js';
import { switchGroup, markSwitch, displayHandlers, SEASON_OPTIONS, THEME_OPTIONS } from './header.js';
import { roleSwitcher, bindRoleSwitcher } from './role-switcher.js';
import { mountNotificationList } from './notification-list.js';
import { openModal } from './modal.js';

function navItems(user) {
  return ROLE_NAV[user.role].filter((name) => ROUTES[name] && ROUTES[name].nav !== false && canAccess(ROUTES[name].access, user) && routeEnabled(name));
}

function navLink(name, current, cls = '') {
  const r = ROUTES[name];
  const label = r.role && r.role !== ROUTES[current]?.role ? `${ROLES[r.role].short} ${r.title.toLowerCase()}` : r.title;
  return html`<a class="${cls}" href="${url(name)}"${name === current ? html` aria-current="page"` : ''}><span class="nav-icon" aria-hidden="true">${r.icon}</span><span class="nav-label">${label}</span></a>`;
}

function topTemplate(user, current, search) {
  const unread = unreadCount(user);
  return html`
    ${APP.env === 'development' ? html`<div class="dev-banner">Demo build — sign-in, bookings, payments, rides and approvals are demo interactions.</div>` : ''}
    <div class="shell-top-inner">
      <a class="brand-link" href="${url('home')}" aria-label="${APP.name} public site">
        <span class="logo-mark logo-sm" aria-hidden="true">?</span>
        <span class="brand-name brand-sm">${APP.name}</span>
      </a>
      <span class="role-badge"><span aria-hidden="true">${ROLES[user.role].icon}</span> ${ROLES[user.role].short}</span>
      ${search ? html`
        <form class="shell-search" role="search" data-shell-search>
          <label class="visually-hidden" for="shell-search-input">${search.label || 'Search'}</label>
          <input id="shell-search-input" type="search" name="q" placeholder="${search.placeholder || 'Search…'}" autocomplete="off">
        </form>` : ''}
      <div class="shell-tools">
        <div class="shell-display">
          ${switchGroup('Season look', 'season', SEASON_OPTIONS, getSeason())}
          ${switchGroup('Colour theme', 'theme', THEME_OPTIONS, getTheme())}
        </div>
        ${roleSwitcher(user, 'role-switch-shell')}
        <div class="popover-wrap">
          <button type="button" class="icon-btn bell" data-action="toggle-bell" aria-expanded="false" aria-controls="bell-panel" aria-label="Notifications${unread ? `, ${unread} unread` : ''}">
            🔔<span class="bell-count" data-bell-count${unread ? '' : html` hidden`}>${unread || ''}</span>
          </button>
          <div class="popover" id="bell-panel" hidden></div>
        </div>
        <div class="popover-wrap">
          <button type="button" class="avatar-btn" data-action="toggle-profile" aria-expanded="false" aria-controls="profile-menu" aria-label="Account menu for ${user.name}">
            <span class="avatar avatar-sm" aria-hidden="true">${user.initials}</span>
          </button>
          <div class="popover menu" id="profile-menu" hidden>
            <p class="menu-head"><b>${user.name}</b><span>${ROLES[user.role].label}</span></p>
            <a href="${url(`${user.role}/profile`)}">👤 My profile</a>
            <a href="${url(`${user.role}/settings`)}">⚙️ Settings</a>
            <a href="${url('home')}">🌍 Public site</a>
            <button type="button" data-action="sign-out">↩︎ Sign out</button>
          </div>
        </div>
      </div>
    </div>
    <div class="imigongo slim" aria-hidden="true"></div>`;
}

function crumbsTemplate(user, current, crumbs, back) {
  const home = homeRoute(user.role);
  const trail = crumbs || (current === home ? [] : [{ label: ROUTES[home].title, href: url(home) }]);
  const backHref = back !== undefined ? back : (current === home ? null : url(home));
  return html`
    <div class="crumbs-row">
      ${backHref ? html`<a class="back-btn" href="${backHref}">← Back</a>` : ''}
      <nav aria-label="Breadcrumb">
        <ol class="breadcrumbs">
          <li><a href="${url('home')}">Byabereyehe</a></li>
          ${trail.map((c) => html`<li><a href="${c.href}">${c.label}</a></li>`)}
          <li aria-current="page">${ROUTES[current].title}</li>
        </ol>
      </nav>
    </div>`;
}

function closePopovers(root, except) {
  root.querySelectorAll('.popover').forEach((p) => {
    if (p === except) return;
    p.hidden = true;
    const btn = root.querySelector(`[aria-controls="${p.id}"]`);
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });
}

function togglePopover(root, btn) {
  const panel = document.getElementById(btn.getAttribute('aria-controls'));
  const open = panel.hidden;
  closePopovers(root, panel);
  panel.hidden = !open;
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) {
    const first = panel.querySelector('a, button');
    if (first) first.focus();
  }
}

/**
 * @param {string} current  route name, e.g. 'driver/dashboard'
 * @param {object} [opts]   { search: { placeholder, label, onSearch(q) }, crumbs: [{label, href}], back: href|null }
 */
export function initShell(current, opts = {}) {
  if (!guardRoute(current)) return null;
  const user = currentUser();
  const top = $('#shell-top');
  const items = navItems(user);

  render(top, topTemplate(user, current, opts.search));
  render($('#shell-nav'), html`
    <div class="shell-nav-inner">
      <p class="nav-title">${ROLES[user.role].label}</p>
      ${items.map((n) => navLink(n, current))}
      <p class="nav-title">Byabereyehe</p>
      <a href="${url('home')}"><span class="nav-icon" aria-hidden="true">🌍</span><span class="nav-label">Public site</span></a>
    </div>`);

  const tabs = tabsFor(user.role).filter((n) => items.includes(n)).slice(0, 4);
  render($('#shell-tabs'), html`
    ${tabs.map((n) => navLink(n, current, 'tab'))}
    <button type="button" class="tab" data-action="more"><span class="nav-icon" aria-hidden="true">☰</span><span class="nav-label">More</span></button>`);

  render($('#shell-crumbs'), crumbsTemplate(user, current, opts.crumbs, opts.back));

  mountNotificationList($('#bell-panel'), user, { limit: 8 });

  onAction(top, {
    ...displayHandlers(top),
    'toggle-bell': (btn) => togglePopover(top, btn),
    'toggle-profile': (btn) => togglePopover(top, btn),
    'sign-out'() { signOut(); window.location.href = url('home'); },
  });
  onAction($('#shell-tabs'), {
    more() {
      openModal({
        title: 'Menu',
        body: html`<nav class="more-nav" aria-label="All pages">${items.map((n) => navLink(n, current))}<a href="${url('home')}"><span class="nav-icon" aria-hidden="true">🌍</span><span class="nav-label">Public site</span></a></nav>`,
        actions: [{ label: 'Close', value: 'close', variant: 'btn-outline' }],
      });
    },
  });
  bindRoleSwitcher(top);

  const searchForm = $('[data-shell-search]', top);
  if (searchForm && opts.search && opts.search.onSearch) {
    searchForm.addEventListener('submit', (e) => e.preventDefault());
    searchForm.q.addEventListener('input', () => opts.search.onSearch(searchForm.q.value.trim()));
  }

  document.addEventListener('click', (e) => { if (!e.target.closest('.popover-wrap')) closePopovers(top); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = top.querySelector('.popover:not([hidden])');
    if (open) {
      closePopovers(top);
      const btn = top.querySelector(`[aria-controls="${open.id}"]`);
      if (btn) btn.focus();
    }
  });

  const updateBell = () => {
    const n = unreadCount(user);
    const badge = $('[data-bell-count]', top);
    badge.textContent = n || '';
    badge.hidden = !n;
    $('[data-action="toggle-bell"]', top).setAttribute('aria-label', `Notifications${n ? `, ${n} unread` : ''}`);
  };
  window.addEventListener('app:storage', (e) => { if (e.detail.name === 'notifications') updateBell(); });
  window.addEventListener('app:preferences', (e) => {
    if (e.detail.theme) markSwitch(top, 'theme', e.detail.theme);
    if (e.detail.season) markSwitch(top, 'season', e.detail.season);
  });

  showFlash();
  return { user };
}
