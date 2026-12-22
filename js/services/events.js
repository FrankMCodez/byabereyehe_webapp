/**
 * Events: the public listings plus events created by organizers.
 *
 *  - Seed listings (data/events.js) come from public sources and carry a
 *    source badge linking to the original post.
 *  - Organizer events live in this service's store, with a status:
 *      draft → pending (in the System Admin queue) → live | rejected, or cancelled.
 *    Only live ones are public. In the demo build they show a "Demo listing" badge.
 *
 * Writes (create, submit, cancel…) are in services/organizer.js.
 * DEMO: stored on this device. BACKEND TODO: /events API.
 */
import { EVENTS } from '../data/events.js';
import { DEMO_ORGANIZER_EVENTS, FIRST_ORGANIZER_EVENT_ID } from '../data/organizer.js';
import { storage } from '../core/storage.js';
import { getVenueSync } from './venues.js';
import { getUser } from './users.js';
import { money, shortDate, todayISO, weekendRange, overlaps } from '../core/format.js';

const KEY = 'organizerEvents';

/* ----- Organizer event store (used by services/organizer.js) ----- */

export function organizerEventsRaw() {
  const list = storage.get(KEY);
  return Array.isArray(list) ? list : DEMO_ORGANIZER_EVENTS.map((e) => ({ ...e }));
}

export function saveOrganizerEvents(list) {
  storage.set(KEY, list);
}

export function nextEventId() {
  const ids = organizerEventsRaw().map((e) => e.id);
  return Math.max(FIRST_ORGANIZER_EVENT_ID - 1, ...ids) + 1;
}

/* ----- Reading ----- */

function lowestPrice(event) {
  const prices = (event.ticketTypes || []).map((t) => Number(t.price)).filter((p) => p >= 0);
  return prices.length ? Math.min(...prices) : null;
}

function organizerFields(event) {
  const owner = getUser(event.ownerId);
  const price = lowestPrice(event);
  const many = (event.ticketTypes || []).length > 1;
  return {
    time: event.endTime ? `${event.startTime}–${event.endTime}` : event.startTime ? `from ${event.startTime}` : '',
    price,
    priceLabel: price === null ? 'Price to be announced' : price === 0 ? 'Free' : `${many ? 'From ' : ''}${money(price)}`,
    organizer: owner ? owner.organization || owner.name : 'Organizer',
    source: { type: 'organizer', handle: owner ? owner.organization || owner.name : 'Organizer', url: '' },
    isOrganizerEvent: true,
  };
}

function hydrate(event) {
  const venue = event.venueId ? getVenueSync(event.venueId) : null;
  const base = event.ownerId ? { ...event, ...organizerFields(event) } : { ...event };
  return {
    ...base,
    venue: venue && venue.status === 'live' ? venue : null,
    venueName: venue ? venue.name : event.venueName,
    area: event.area || (venue ? venue.area : ''),
    endDate: event.endDate || event.date,
  };
}

function everyEvent() {
  return [...EVENTS, ...organizerEventsRaw()];
}

const isPublic = (e) => !e.ownerId || e.status === 'live';

/** Public listings: seed events and live organizer events. */
export async function listEvents() {
  return everyEvent().filter(isPublic).map(hydrate);
}

/** A public event, or (with { any: true }) an organizer event in any state. */
export async function getEvent(id, { any = false } = {}) {
  const event = everyEvent().find((e) => e.id === Number(id));
  if (!event || (!any && !isPublic(event))) return null;
  return hydrate(event);
}

export async function listEventsAtVenue(venueId) {
  return everyEvent().filter((e) => e.venueId === venueId && isPublic(e)).map(hydrate);
}

/** Every event an organizer owns, in any state. */
export async function listOrganizerEvents(ownerId) {
  return organizerEventsRaw().filter((e) => e.ownerId === ownerId).map(hydrate);
}

/** Organizer events at a venue (any state but draft), for the venue owner. */
export async function listHostedEvents(venueId) {
  return organizerEventsRaw().filter((e) => e.venueId === venueId && e.status !== 'draft').map(hydrate);
}

/* ----- Helpers that work on hydrated events ----- */

export function isPast(event, today = todayISO()) {
  return event.endDate < today;
}

/** Status to show an organizer: past wins over live. */
export function displayStatus(event) {
  if (event.status === 'live' && isPast(event)) return 'past';
  return event.status || 'live';
}

export function isOn(event, startISO, endISO = startISO) {
  return overlaps(event.date, event.endDate, startISO, endISO);
}

export function isThisWeekend(event, today = todayISO()) {
  const { start, end } = weekendRange(today);
  return isOn(event, start, end);
}

export function isFestive(event) {
  return /christmas|x-mas|noheli/i.test(event.title);
}

/** 'Thu 24 Dec · 18:00–22:00' or 'Thu 24 Dec – Sun 27 Dec · Daytime' */
export function dateLabel(event) {
  const range = event.endDate !== event.date
    ? `${shortDate(event.date)} – ${shortDate(event.endDate)}`
    : shortDate(event.date);
  return event.time ? `${range} · ${event.time}` : range;
}

export function byDate(a, b) {
  return a.date.localeCompare(b.date) || a.id - b.id;
}
