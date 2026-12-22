/**
 * Route registry: every page, its file, who may open it, and where it appears
 * in navigation. Build links with url(); never hard-code paths in scripts.
 *
 * access: 'public' | 'signed-in' | a capability from core/access.js (e.g. 'area.driver')
 * nav:    'primary' | 'personal' | 'footer' | undefined — public header groups
 * role:   set on role-area pages (pages/<role>/<screen>.html)
 */
import { ROOT } from '../config.js';
import { ROLE_KEYS } from './access.js';

const PUBLIC_ROUTES = {
  home:     { path: 'index.html',             title: 'Discover',     icon: '🔍', access: 'public', nav: 'primary' },
  events:   { path: 'pages/events.html',      title: 'Events',       icon: '🎟️', access: 'public', nav: 'primary' },
  event:    { path: 'pages/event.html',       title: 'Event',                    access: 'public' },
  venues:   { path: 'pages/venues.html',      title: 'Venues',       icon: '📍', access: 'public', nav: 'primary' },
  venue:    { path: 'pages/venue.html',       title: 'Venue',                    access: 'public' },
  map:      { path: 'pages/map.html',         title: 'Map',          icon: '🗺️', access: 'public', nav: 'primary' },
  ride:     { path: 'pages/ride.html',        title: 'Ride Me Home', icon: '🚗', access: 'public', nav: 'primary' },
  saved:    { path: 'pages/saved.html',       title: 'Saved & Plan', icon: '❤️', access: 'public', nav: 'personal', counter: 'saved' },
  bookings: { path: 'pages/bookings.html',    title: 'My bookings',  icon: '🎫', access: 'public', nav: 'personal', counter: 'bookings' },
  login:    { path: 'pages/login.html',       title: 'Sign in',      icon: '🔑', access: 'public' },
  concept:  { path: 'docs/concept-note.html', title: 'Concept note',             access: 'public', nav: 'footer' },
};

/**
 * Screens inside each role area. Later build steps add screens here;
 * `tab: true` puts the screen in the phone bottom tab bar (max 4 + More).
 */
export const ROLE_SCREENS = Object.freeze({
  dashboard: { title: 'Dashboard', icon: '🏠', tab: true },
  profile:   { title: 'Profile',   icon: '👤', tab: true },
  settings:  { title: 'Settings',  icon: '⚙️', tab: true },
});

const ROLE_ROUTES = {};
ROLE_KEYS.forEach((role) => {
  Object.entries(ROLE_SCREENS).forEach(([screen, meta]) => {
    ROLE_ROUTES[`${role}/${screen}`] = {
      path: `pages/${role}/${screen}.html`,
      title: meta.title,
      icon: meta.icon,
      tab: meta.tab,
      access: `area.${role}`,
      role,
      screen,
    };
  });
});

export const ROUTES = Object.freeze({ ...PUBLIC_ROUTES, ...ROLE_ROUTES });

/**
 * Role navigation: role-area screens first, then public pages that role uses.
 * Order = sidebar order. Only routes the user can open are shown.
 */
export const ROLE_NAV = Object.freeze({
  user:       ['user/dashboard', 'events', 'saved', 'bookings', 'ride', 'map', 'user/profile', 'user/settings'],
  business:   ['business/dashboard', 'venues', 'events', 'business/profile', 'business/settings'],
  organizer:  ['organizer/dashboard', 'events', 'venues', 'organizer/profile', 'organizer/settings'],
  driver:     ['driver/dashboard', 'map', 'driver/profile', 'driver/settings'],
  provider:   ['provider/dashboard', 'map', 'provider/profile', 'provider/settings'],
  admin:      ['admin/dashboard', 'events', 'venues', 'admin/profile', 'admin/settings'],
  superadmin: ['superadmin/dashboard', 'admin/dashboard', 'events', 'superadmin/profile', 'superadmin/settings'],
});

/** Link to a page, with optional query parameters: url('event', { id: 3 }). */
export function url(name, params = {}) {
  const route = ROUTES[name];
  if (!route) throw new Error(`Unknown route: ${name}`);
  const target = new URL(route.path, ROOT);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') target.searchParams.set(k, v);
  });
  return target.pathname + target.search + target.hash;
}

/** Read a query parameter from the current page URL. */
export function param(name) {
  return new URLSearchParams(window.location.search).get(name);
}

/** Replace the current URL's query string without reloading (for shareable filters). */
export function setParams(params) {
  const next = new URL(window.location.href);
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '' || v === false) next.searchParams.delete(k);
    else next.searchParams.set(k, v);
  });
  window.history.replaceState(null, '', next.pathname + next.search + next.hash);
}

/** True when `path` is a page inside this site (used to validate ?next= redirects). */
export function isInternalPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return false;
  return path.startsWith(ROOT.pathname);
}
