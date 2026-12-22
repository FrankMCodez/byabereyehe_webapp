/**
 * Bookings: tickets for events and table requests at venues.
 *
 * Statuses: requested → confirmed → checked-in   (or declined / cancelled / no-show)
 *  - paid or free tickets are confirmed at once (DEMO payment, no money moves)
 *  - tickets with no published price, and all tables, start as `requested`
 *    and are confirmed by the venue / organizer (steps 3)
 *
 * BACKEND TODO: POST /bookings, MoMo / Airtel payment callback, venue actions.
 */
import { storage } from '../core/storage.js';
import { todayISO } from '../core/format.js';
import { hasCapability } from '../core/access.js';
import { getEvent, isPast } from './events.js';
import { getVenue } from './venues.js';
import { getConfig, ticketFee } from './platform.js';
import { addTransaction, getMethod, methodLabel } from './wallet.js';
import { notify } from './notifications.js';
import { listUsers } from './users.js';

const KEY = 'bookings';

export const TABLE_SIZES = Object.freeze([2, 4, 6, 8, 10]);
export const TABLE_TIMES = Object.freeze(['18:00', '19:00', '20:00', '21:00', '22:00', '23:00']);
export const ACTIVE_STATUSES = Object.freeze(['requested', 'confirmed', 'checked-in']);

export const STATUS_LABELS = Object.freeze({
  requested: 'Waiting for the venue',
  confirmed: 'Confirmed',
  'checked-in': 'Checked in',
  declined: 'Declined',
  cancelled: 'Cancelled',
  'no-show': 'No-show',
});

function all() {
  const list = storage.get(KEY, []);
  return Array.isArray(list) ? list.filter((b) => b && b.kind) : []; // ignore pre-step-2 records
}

function saveAll(list) {
  storage.set(KEY, list);
}

function makeReference() {
  const date = todayISO().slice(2).replace(/-/g, '');
  const code = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BYB-${date}-${code}`;
}

/** The business owner who runs a venue (set up in step 3). */
function ownerOf(venueId) {
  return listUsers().find((u) => Array.isArray(u.venueIds) && u.venueIds.includes(venueId)) || null;
}

/** Price summary shown before checkout and stored on the booking. */
export function priceSummary(event, quantity) {
  if (!event || event.price === null || event.price === undefined) return { known: false, unit: null, subtotal: 0, fee: 0, total: 0 };
  const subtotal = event.price * quantity;
  const fee = ticketFee(subtotal);
  return { known: true, unit: event.price, subtotal, fee, total: subtotal + fee };
}

export async function createBooking(user, input) {
  if (!user) throw new Error('Sign in to book.');
  if (!hasCapability(user, 'bookings.create')) throw new Error('Bookings are made from a General user account.');
  const { kind, eventId = null, quantity = 1, partySize = 2, date = '', time = '', note = '', methodId = '' } = input;

  const event = eventId ? await getEvent(eventId) : null;
  if (eventId && !event) throw new Error('That event no longer exists.');
  if (event && isPast(event)) throw new Error('This event has ended.');
  const venueId = event ? event.venueId : input.venueId;
  const venue = venueId ? await getVenue(venueId) : null;

  let booking = {
    reference: makeReference(),
    userId: user.id,
    userName: user.name,
    kind,
    eventId: event ? event.id : null,
    venueId: venueId || null,
    title: event ? event.title : venue ? venue.name : 'Booking',
    place: event ? event.venueName : venue ? venue.name : '',
    date: event ? event.date : date,
    time: event ? event.time : time,
    note: note.slice(0, 300),
    createdAt: new Date().toISOString(),
  };

  if (kind === 'ticket') {
    if (!event) throw new Error('Tickets are booked from an event page.');
    if (!getConfig().flags.ticketing) throw new Error('Ticket sales are paused right now.');
    const qty = Number(quantity);
    if (!(qty >= 1 && qty <= 10)) throw new Error('Choose between 1 and 10 tickets.');
    const price = priceSummary(event, qty);
    if (price.known && price.total > 0 && !getMethod(user.id, methodId)) throw new Error('Choose a payment method, or add one in your Wallet.');
    booking = { ...booking, quantity: qty, ...price, status: price.known ? 'confirmed' : 'requested' };
    if (price.total > 0) {
      booking.methodId = methodId;
      booking.methodLabel = methodLabel(getMethod(user.id, methodId));
      booking.paid = true;
    }
  } else if (kind === 'table') {
    if (!venueId) throw new Error('Choose a venue for your table.');
    const size = Number(partySize);
    if (!TABLE_SIZES.includes(size)) throw new Error('Choose a table size.');
    if (!booking.date || booking.date < todayISO()) throw new Error('Choose a date from today onwards.');
    if (!event && !TABLE_TIMES.includes(booking.time)) throw new Error('Choose a time.');
    booking = { ...booking, partySize: size, total: 0, known: false, status: 'requested' };
  } else {
    throw new Error('Choose a ticket or a table.');
  }

  booking.history = [{ status: booking.status, at: booking.createdAt }];
  saveAll([booking, ...all()]);

  if (booking.paid) {
    addTransaction(user.id, { type: 'payment', amount: booking.total, methodId, reference: booking.reference, description: `${booking.quantity} × ticket · ${booking.title}` });
  }
  notify({
    to: user.id,
    type: 'booking',
    title: booking.status === 'confirmed' ? `Booking confirmed: ${booking.title}` : `Request sent: ${booking.title}`,
    body: booking.status === 'confirmed' ? `Your booking code is ${booking.reference}.` : 'We\'ll notify you when the venue responds.',
  });
  const owner = venueId ? ownerOf(venueId) : null;
  if (owner) notify({ to: owner.id, type: 'booking', title: `New ${kind} ${booking.status === 'requested' ? 'request' : 'booking'}`, body: `${user.name} · ${booking.title}` });
  return booking;
}

export async function listBookings({ userId = '', venueId = '', eventId = null } = {}) {
  return all().filter((b) => (!userId || b.userId === userId) && (!venueId || b.venueId === venueId) && (eventId === null || b.eventId === Number(eventId)));
}

export async function getBooking(reference) {
  return all().find((b) => b.reference === reference) || null;
}

/** Venue / organizer / admin actions (steps 3 and 5) and the user's own cancel. */
export async function setBookingStatus(reference, status, { by, reason = '' } = {}) {
  const list = all();
  const booking = list.find((b) => b.reference === reference);
  if (!booking) throw new Error('Booking not found.');
  const at = new Date().toISOString();
  const updated = { ...booking, status, reason, history: [...(booking.history || []), { status, at, by: by ? by.id : null }] };
  saveAll(list.map((b) => (b.reference === reference ? updated : b)));
  if (!by || by.id !== booking.userId) {
    notify({ to: booking.userId, type: 'booking', title: `${STATUS_LABELS[status] || status}: ${booking.title}`, body: status === 'confirmed' ? `Your booking code is ${booking.reference}.` : reason });
  }
  return updated;
}

export async function cancelBooking(user, reference) {
  const booking = await getBooking(reference);
  if (!booking || booking.userId !== user.id) throw new Error('Booking not found.');
  if (!['requested', 'confirmed'].includes(booking.status)) throw new Error('This booking can no longer be cancelled.');
  const updated = await setBookingStatus(reference, 'cancelled', { by: user });
  if (booking.paid) {
    addTransaction(user.id, { type: 'refund', amount: -booking.total, methodId: booking.methodId, reference, description: `Refund · ${booking.title}` });
  }
  notify({ to: user.id, type: 'booking', title: `Cancelled: ${booking.title}`, body: booking.paid ? 'A refund has been issued to your payment method (demo).' : '' });
  return updated;
}

export function isUpcomingBooking(b, today = todayISO()) {
  return ACTIVE_STATUSES.includes(b.status) && (!b.date || b.date >= today);
}

export function activeBookingCount(userId) {
  if (!userId) return 0;
  const today = todayISO();
  return all().filter((b) => b.userId === userId && isUpcomingBooking(b, today)).length;
}
