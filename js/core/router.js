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
  ride:     { path: 'pages/ride.html',        title: 'Ride Me Home', icon: '🚗', access: 'public', nav: 'primary', flag: 'rideMeHome' },
  saved:    { path: 'pages/saved.html',       title: 'Saved & Plan', icon: '❤️', access: 'public', nav: 'personal', counter: 'saved' },
  bookings: { path: 'pages/bookings.html',    title: 'My bookings',  icon: '🎫', access: 'public', nav: 'personal', counter: 'bookings' },
  login:    { path: 'pages/login.html',       title: 'Sign in',      icon: '🔑', access: 'public' },
  concept:  { path: 'docs/concept-note.html', title: 'Concept note',             access: 'public', nav: 'footer' },
};

/**
 * Screens inside each role area. Every role has dashboard / profile / settings;
 * later build steps add role screens to ROLE_EXTRA_SCREENS.
 * `nav: false` keeps a screen out of the menu (e.g. a detail page).
 * `flag` hides the screen when that feature flag is off (services/platform.js).
 */
const COMMON_SCREENS = {
  dashboard: { title: 'Dashboard', icon: '🏠' },
  profile:   { title: 'Profile',   icon: '👤' },
  settings:  { title: 'Settings',  icon: '⚙️' },
};

const ROLE_EXTRA_SCREENS = {
  user: {
    saved:    { title: 'Saved & groups', icon: '❤️' },
    plan:     { title: 'Group plan',     icon: '🗳️', nav: false },
    bookings: { title: 'My bookings',    icon: '🎫' },
    rides:    { title: 'Rides',          icon: '🚗', flag: 'rideMeHome' },
    wallet:   { title: 'Wallet',         icon: '💳' },
  },
  organizer: {
    events:       { title: 'My events',           icon: '🎤' },
    'event-edit': { title: 'Event editor',        icon: '✏️', nav: false },
    attendees:    { title: 'Tickets & check-in',  icon: '🎫' },
    promotion:    { title: 'Promotion',           icon: '📣' },
    earnings:     { title: 'Earnings & payouts',  icon: '💰' },
  },
  business: {
    bookings:     { title: 'Bookings & tables',   icon: '🍽️' },
    venues:       { title: 'My venues',           icon: '🏢' },
    'venue-edit': { title: 'Edit venue',          icon: '✏️', nav: false },
    offers:       { title: 'Offers & events',     icon: '🎉' },
    reviews:      { title: 'Reviews',             icon: '⭐' },
    earnings:     { title: 'Earnings & payouts',  icon: '💰' },
    staff:        { title: 'Staff',               icon: '👥' },
  },
};

const ROLE_ROUTES = {};
ROLE_KEYS.forEach((role) => {
  Object.entries({ ...COMMON_SCREENS, ...(ROLE_EXTRA_SCREENS[role] || {}) }).forEach(([screen, meta]) => {
    ROLE_ROUTES[`${role}/${screen}`] = {
      path: `pages/${role}/${screen}.html`,
      ...meta,
      access: `area.${role}`,
      role,
      screen,
    };
  });
});

export const ROUTES = Object.freeze({ ...PUBLIC_ROUTES, ...ROLE_ROUTES });

/**
 * Role navigation: role-area screens and the public pages that role uses.
 * Order = sidebar order. Only routes the user can open (and whose feature is on) show.
 */
export const ROLE_NAV = Object.freeze({
  user:       ['user/dashboard', 'events', 'venues', 'map', 'user/saved', 'user/bookings', 'user/rides', 'user/wallet', 'user/profile', 'user/settings'],
  business:   ['business/dashboard', 'business/bookings', 'business/venues', 'business/offers', 'business/reviews', 'business/earnings', 'business/staff', 'venues', 'business/profile', 'business/settings'],
  organizer:  ['organizer/dashboard', 'organizer/events', 'organizer/attendees', 'organizer/promotion', 'organizer/earnings', 'events', 'venues', 'organizer/profile', 'organizer/settings'],
  driver:     ['driver/dashboard', 'map', 'driver/profile', 'driver/settings'],
  provider:   ['provider/dashboard', 'map', 'provider/profile', 'provider/settings'],
  admin:      ['admin/dashboard', 'events', 'venues', 'admin/profile', 'admin/settings'],
  superadmin: ['superadmin/dashboard', 'admin/dashboard', 'events', 'superadmin/profile', 'superadmin/settings'],
});

/** Phone bottom tab bar: up to four items per role, plus "More". */
export const ROLE_TABS = Object.freeze({
  user: ['user/dashboard', 'events', 'user/bookings', 'user/rides'],
  organizer: ['organizer/dashboard', 'organizer/events', 'organizer/attendees', 'organizer/earnings'],
  business: ['business/dashboard', 'business/bookings', 'business/venues', 'business/reviews'],
});

export function tabsFor(role) {
  return ROLE_TABS[role] || [`${role}/dashboard`, `${role}/profile`, `${role}/settings`];
}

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
