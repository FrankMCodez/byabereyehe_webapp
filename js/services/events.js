/**
 * Events service. Reads seed data today; swap the bodies for fetch() calls to
 * the events API later — the function signatures stay the same.
 */
import { EVENTS } from '../data/events.js';
import { VENUES } from '../data/venues.js';
import { shortDate, todayISO, weekendRange, overlaps } from '../core/format.js';

const venueById = new Map(VENUES.map((v) => [v.id, v]));

function hydrate(event) {
  const venue = event.venueId ? venueById.get(event.venueId) || null : null;
  return {
    ...event,
    venue,
    venueName: venue ? venue.name : event.venueName,
    endDate: event.endDate || event.date,
  };
}

export async function listEvents() {
  return EVENTS.map(hydrate);
}

export async function getEvent(id) {
  const event = EVENTS.find((e) => e.id === Number(id));
  return event ? hydrate(event) : null;
}

export async function listEventsAtVenue(venueId) {
  return EVENTS.filter((e) => e.venueId === venueId).map(hydrate);
}

/* ----- Helpers that work on hydrated events ----- */

export function isPast(event, today = todayISO()) {
  return event.endDate < today;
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
