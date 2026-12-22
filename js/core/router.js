/**
 * Route registry: every page, its file, who may open it, and where it appears
 * in the navigation. Build links with url(); never hard-code paths in pages.
 *
 * access: 'public'  — anyone
 *         'partner' — business owners, event organizers, super admins
 *         'admin'   — system admins, super admins
 * nav:    'primary' | 'personal' | 'partner' | 'footer' | undefined (not listed)
 */
import { ROOT } from '../config.js';

export const ROUTES = Object.freeze({
  home:     { path: 'index.html',            title: 'Discover',      icon: '🔍', access: 'public',  nav: 'primary' },
  events:   { path: 'pages/events.html',     title: 'Events',        icon: '🎟️', access: 'public',  nav: 'primary' },
  event:    { path: 'pages/event.html',      title: 'Event',                     access: 'public' },
  venues:   { path: 'pages/venues.html',     title: 'Venues',        icon: '📍', access: 'public',  nav: 'primary' },
  venue:    { path: 'pages/venue.html',      title: 'Venue',                     access: 'public' },
  map:      { path: 'pages/map.html',        title: 'Map',           icon: '🗺️', access: 'public',  nav: 'primary' },
  ride:     { path: 'pages/ride.html',       title: 'Ride Me Home',  icon: '🚗', access: 'public',  nav: 'primary' },
  saved:    { path: 'pages/saved.html',      title: 'Saved & Plan',  icon: '❤️', access: 'public',  nav: 'personal', counter: 'saved' },
  bookings: { path: 'pages/bookings.html',   title: 'My bookings',   icon: '🎫', access: 'public',  nav: 'personal', counter: 'bookings' },
  business: { path: 'pages/business.html',   title: 'Business',      icon: '🏢', access: 'partner', nav: 'partner' },
  admin:    { path: 'pages/admin.html',      title: 'Admin',         icon: '🛡️', access: 'admin',   nav: 'partner' },
  concept:  { path: 'docs/concept-note.html', title: 'Concept note',             access: 'public',  nav: 'footer' },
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
