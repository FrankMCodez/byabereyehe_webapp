/**
 * Site header: brand, season / theme switches, development role switcher and
 * the main navigation (filtered by what the current role may open).
 */
import { APP } from '../config.js';
import { ROUTES, url } from '../core/router.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { ROLES, canAccess } from '../core/access.js';
import { getTheme, setTheme, getSeason, setSeason, getRole, setRole } from '../core/preferences.js';
import { savedCount } from '../services/saved.js';
import { activeBookingCount } from '../services/bookings.js';
import { toast } from './toast.js';

const COUNTERS = { saved: savedCount, bookings: activeBookingCount };

function navLink(name, current) {
  const route = ROUTES[name];
  const counter = route.counter ? html`<span class="nav-count" data-counter="${route.counter}">${COUNTERS[route.counter]() || ''}</span>` : '';
  return html`<a href="${url(name)}"${current === name ? html` aria-current="page"` : ''}><span aria-hidden="true">${route.icon}</span>${route.title}${counter}</a>`;
}

function switchGroup(label, attr, options, active) {
  return html`<div class="${attr}-switch" role="group" aria-label="${label}">
    ${options.map(([value, text]) => html`<button type="button" data-action="${attr}" data-value="${value}" class="${value === active ? 'active' : ''}" aria-pressed="${value === active ? 'true' : 'false'}">${text}</button>`)}
  </div>`;
}

function template(current) {
  const role = getRole();
  const names = Object.keys(ROUTES);
  const visible = (nav) => names.filter((n) => ROUTES[n].nav === nav && canAccess(ROUTES[n].access, role));
  const partner = visible('partner');

  return html`
    ${APP.env === 'development' ? html`<div class="dev-banner">Development build — bookings, payments and rides are simulated until the backend is connected.</div>` : ''}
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
          ${switchGroup('Season look', 'season', [['normal', 'Normal'], ['festive', '🎄 Festive']], getSeason())}
          ${switchGroup('Colour theme', 'theme', [['light', '☀️ Light'], ['dark', '🌙 Dark']], getTheme())}
          ${APP.env === 'development' ? html`
            <label class="role-picker">Role
              <select data-role-select aria-describedby="role-help">
                ${ROLES.map((r) => html`<option${r === role ? html` selected` : ''}>${r}</option>`)}
              </select>
              <span id="role-help" class="visually-hidden">Development only: preview the app as another role until sign-in exists.</span>
            </label>` : ''}
        </div>
      </div>
      <nav class="site-nav" aria-label="Main">
        ${visible('primary').map((n) => navLink(n, current))}
        <span class="nav-sep" aria-hidden="true"></span>
        ${visible('personal').map((n) => navLink(n, current))}
        ${partner.length ? html`<span class="nav-sep" aria-hidden="true"></span>${partner.map((n) => navLink(n, current))}` : ''}
      </nav>
    </div>
    <div class="imigongo slim" aria-hidden="true"></div>`;
}

function updateCounters(root) {
  root.querySelectorAll('[data-counter]').forEach((el) => {
    el.textContent = COUNTERS[el.dataset.counter]() || '';
  });
}

function markSwitch(root, group, value) {
  root.querySelectorAll(`[data-action="${group}"]`).forEach((b) => {
    const on = b.dataset.value === value;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

export function renderHeader(current) {
  const root = document.getElementById('site-header');
  if (!root) return;
  render(root, template(current));

  onAction(root, {
    theme(el) {
      setTheme(el.dataset.value);
      markSwitch(root, 'theme', el.dataset.value);
    },
    season(el) {
      setSeason(el.dataset.value);
      markSwitch(root, 'season', el.dataset.value);
      toast(el.dataset.value === 'festive' ? '🎄 Festive look — December in Kigali' : 'Normal look — everyday Kigali');
    },
  });

  const select = $('[data-role-select]', root);
  if (select) {
    select.addEventListener('change', () => {
      setRole(select.value);
      window.location.reload(); // re-check page access and navigation for the new role
    });
  }

  window.addEventListener('app:storage', () => updateCounters(root));
}
