/**
 * Venues: the public directory (seed data) plus venues run by business owners.
 *
 *  - Seed venues (data/venues.js) are real places taken from public listings.
 *  - Demo venues (data/business.js) are made up and carry `demo: true`.
 *  - Owners edit their venues (stored as patches) and add new ones, which go
 *    to the System Admin approval queue first (status pending → live / rejected).
 *
 * Public pages only see live venues. DEMO: stored on this device.
 * BACKEND TODO: /venues API with owner endpoints.
 */
import { VENUES } from '../data/venues.js';
import { DEMO_VENUES } from '../data/business.js';
import { AREAS } from '../data/map-layers.js';
import { storage } from '../core/storage.js';
import { submitForApproval } from './approvals.js';
import { notify } from './notifications.js';
import { logAction } from './audit.js';

const EDITS_KEY = 'venueEdits';
const CUSTOM_KEY = 'venuesCustom';

export const VENUE_CATEGORIES = Object.freeze(['Lounge · Nightlife', 'Lounge · Dining', 'Restaurant', 'Bar', 'Club', 'Hotel · Dining · Events', 'Café', 'Event space']);

function edits() {
  return storage.get(EDITS_KEY, {}) || {};
}

function custom() {
  const list = storage.get(CUSTOM_KEY, []);
  return Array.isArray(list) ? list : [];
}

function withEdits(venue) {
  return { status: 'live', ...venue, ...(edits()[venue.id] || {}) };
}

function everyVenue() {
  return [...VENUES, ...DEMO_VENUES, ...custom()].map(withEdits);
}

/** Public directory: live venues only. */
export async function listVenues() {
  return everyVenue().filter((v) => v.status === 'live');
}

/** A live venue, or (with { any: true }) a venue in any state, e.g. for its owner. */
export async function getVenue(id, { any = false } = {}) {
  const venue = everyVenue().find((v) => v.id === id) || null;
  if (!venue) return null;
  return any || venue.status === 'live' ? venue : null;
}

export function getVenueSync(id) {
  return everyVenue().find((v) => v.id === id) || null;
}

export async function listOwnedVenues(ownerId) {
  return everyVenue().filter((v) => v.ownerId === ownerId);
}

export function ownerOfVenue(venueId) {
  const venue = getVenueSync(venueId);
  return venue && venue.ownerId ? venue.ownerId : null;
}

function assertOwner(user, venue) {
  if (!venue) throw new Error('Venue not found.');
  if (venue.ownerId !== user.id) throw new Error('Only the owner can change this venue.');
}

/** Seats from the table setup (used as a hint for capacity). */
export function seatCount(venue) {
  return (venue.tables || []).reduce((sum, t) => sum + Number(t.seats || 0) * Number(t.count || 0), 0);
}

export async function updateVenue(user, id, patch) {
  const venue = getVenueSync(id);
  assertOwner(user, venue);
  const clean = { ...patch };
  delete clean.id; delete clean.ownerId; delete clean.status; delete clean.demo;
  if (clean.areaKey && AREAS[clean.areaKey]) {
    // Map pins stay approximate: neighbourhood centre, nudged so pins don't overlap.
    const [lat, lng] = AREAS[clean.areaKey];
    if (venue.areaKey !== clean.areaKey) Object.assign(clean, { lat: lat + 0.002, lng: lng + 0.002 });
  }
  if (custom().some((v) => v.id === id)) {
    storage.set(CUSTOM_KEY, custom().map((v) => (v.id === id ? { ...v, ...clean } : v)));
  } else {
    const all = edits();
    all[id] = { ...(all[id] || {}), ...clean };
    storage.set(EDITS_KEY, all);
  }
  logAction(user, 'venue.update', venue.name);
  return getVenueSync(id);
}

export async function createVenue(user, data) {
  const name = String(data.name || '').trim();
  if (name.length < 3) throw new Error('Give the venue a name.');
  if (!AREAS[data.areaKey]) throw new Error('Choose the area.');
  const [lat, lng] = AREAS[data.areaKey];
  const id = `v-${Date.now().toString(36)}`;
  const venue = {
    id,
    name,
    short: name,
    category: data.category || VENUE_CATEGORIES[0],
    area: `${data.areaKey}, Kigali`,
    areaKey: data.areaKey,
    handles: 'Listed by its owner',
    about: String(data.about || '').trim(),
    lat: lat - 0.002, lng: lng - 0.002,
    ownerId: user.id,
    status: 'pending',
    capacity: Number(data.capacity) || 0,
    avgSpend: 0,
    photos: [],
    hours: {},
    tables: [],
    createdAt: new Date().toISOString(),
  };
  storage.set(CUSTOM_KEY, [venue, ...custom()]);
  await submitForApproval({ type: 'venue', subjectId: id, title: name, submittedBy: user });
  logAction(user, 'venue.submit', name);
  return venue;
}

/** Called by the approvals service when an admin decides on a venue. */
export async function applyDecision(item) {
  const list = custom();
  if (!list.some((v) => v.id === item.subjectId)) return;
  storage.set(CUSTOM_KEY, list.map((v) => (v.id === item.subjectId
    ? { ...v, status: item.status === 'approved' ? 'live' : 'rejected', reason: item.reason || '' }
    : v)));
}

/** Notify the owner (used by other services when something happens at their venue). */
export function notifyOwner(venueId, message) {
  const ownerId = ownerOfVenue(venueId);
  if (ownerId) notify({ to: ownerId, ...message });
  return ownerId;
}
