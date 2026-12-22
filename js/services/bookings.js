/**
 * Bookings: tickets for events and tables at venues.
 *
 * Statuses: requested → confirmed → checked-in   (or declined / cancelled / no-show)
 *  - paid or free tickets, and paid table packages, are confirmed at once
 *    (DEMO payment, no money moves)
 *  - tickets with no published price and plain table requests start as
 *    `requested`; the venue owner (or the organizer) accepts or declines
 *  - the organizer checks ticket holders in; the venue owner checks tables in
 *
 * BACKEND TODO: POST /bookings, MoMo / Airtel payment callback, venue actions.
 */
import { storage } from '../core/storage.js';
import { todayISO, money } from '../core/format.js';
import { hasCapability } from '../core/access.js';
import { getEvent, isPast } from './events.js';
import { getVenue, ownerOfVenue } from './venues.js';
import { getConfig, ticketFee } from './platform.js';
import { addTransaction, getMethod, methodLabel } from './wallet.js';
import { findValidCode, markCodeUsed } from './discounts.js';
import { notify } from './notifications.js';
import { logAction } from './audit.js';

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

/* ----- Availability ----- */

function soldBy(eventId, field) {
  const counts = {};
  all().filter((b) => b.eventId === Number(eventId) && ACTIVE_STATUSES.includes(b.status) && b[field])
    .forEach((b) => { counts[b[field]] = (counts[b[field]] || 0) + (field === 'packageId' ? 1 : b.quantity || 0); });
  return counts;
}

/** Tickets sold per ticket type: { typeId: count }. */
export function ticketsSold(eventId) {
  return soldBy(eventId, 'ticketTypeId');
}

/** Table packages sold per package: { packageId: count }. */
export function packagesSold(eventId) {
  return soldBy(eventId, 'packageId');
}

export function ticketsLeft(event, typeId) {
  const type = (event.ticketTypes || []).find((t) => t.id === typeId);
  return type ? Math.max(0, type.qty - (ticketsSold(event.id)[typeId] || 0)) : 0;
}

export function packagesLeft(event, packageId) {
  const pkg = (event.tablePackages || []).find((p) => p.id === packageId);
  return pkg ? Math.max(0, pkg.qty - (packagesSold(event.id)[packageId] || 0)) : 0;
}

/* ----- Prices ----- */

/**
 * Price summary shown before checkout and stored on the booking.
 * opts: { kind, ticketTypeId, packageId, discountCode }
 */
export function priceSummary(event, quantity, opts = {}) {
  const none = { known: false, unit: null, subtotal: 0, discount: 0, fee: 0, total: 0 };
  if (!event) return none;
  const { kind = 'ticket', ticketTypeId = '', packageId = '', discountCode = '' } = opts;
  let unit = null;
  let qty = Number(quantity) || 1;
  if (kind === 'table') {
    const pkg = (event.tablePackages || []).find((p) => p.id === packageId);
    if (!pkg) return none;
    unit = pkg.price; qty = 1;
  } else if ((event.ticketTypes || []).length) {
    const type = event.ticketTypes.find((t) => t.id === ticketTypeId) || event.ticketTypes[0];
    unit = type.price;
  } else {
    unit = event.price;
  }
  if (unit === null || unit === undefined) return none;
  const subtotal = unit * qty;
  const code = discountCode ? findValidCode(event, discountCode) : null;
  const discount = code ? Math.round((subtotal * code.percent) / 100 / 100) * 100 : 0;
  const fee = ticketFee(subtotal - discount);
  return { known: true, unit, quantity: qty, subtotal, discount, discountPercent: code ? code.percent : 0, codeId: code ? code.id : '', fee, total: subtotal - discount + fee };
}

/* ----- Creating ----- */

export async function createBooking(user, input) {
  if (!user) throw new Error('Sign in to book.');
  if (!hasCapability(user, 'bookings.create')) throw new Error('Bookings are made from a General user account.');
  const { kind, eventId = null, quantity = 1, partySize = 2, date = '', time = '', note = '', methodId = '', ticketTypeId = '', packageId = '', discountCode = '' } = input;

  const event = eventId ? await getEvent(eventId) : null;
  if (eventId && !event) throw new Error('That event no longer exists.');
  if (event && isPast(event)) throw new Error('This event has ended.');
  const venueId = event ? event.venueId : input.venueId;
  const venue = venueId ? await getVenue(venueId) : null;
  if (!event && input.venueId && !venue) throw new Error('That venue is not taking bookings.');

  let booking = {
    reference: makeReference(),
    userId: user.id,
    userName: user.name,
    userPhone: user.phone,
    kind,
    eventId: event ? event.id : null,
    organizerId: event && event.ownerId ? event.ownerId : null,
    venueId: venueId || null,
    title: event ? event.title : venue ? venue.name : 'Booking',
    place: event ? event.venueName : venue ? venue.name : '',
    date: event ? event.date : date,
    time: event ? event.time : time,
    note: String(note || '').slice(0, 300),
    createdAt: new Date().toISOString(),
  };

  const needsPayment = (price) => price.known && price.total > 0;
  let price = null;

  if (kind === 'ticket') {
    if (!event) throw new Error('Tickets are booked from an event page.');
    if (!getConfig().flags.ticketing) throw new Error('Ticket sales are paused right now.');
    const qty = Number(quantity);
    if (!(qty >= 1 && qty <= 10)) throw new Error('Choose between 1 and 10 tickets.');
    if ((event.ticketTypes || []).length) {
      const type = event.ticketTypes.find((t) => t.id === ticketTypeId);
      if (!type) throw new Error('Choose a ticket type.');
      const left = ticketsLeft(event, type.id);
      if (!left) throw new Error(`${type.name} tickets are sold out.`);
      if (qty > left) throw new Error(`Only ${left} ${type.name} ticket${left === 1 ? '' : 's'} left.`);
      booking = { ...booking, ticketTypeId: type.id, ticketTypeName: type.name };
    }
    if (discountCode && !findValidCode(event, discountCode)) throw new Error("That discount code isn't valid for this event.");
    price = priceSummary(event, qty, { kind, ticketTypeId, discountCode });
    booking = { ...booking, quantity: qty, ...price, status: price.known ? 'confirmed' : 'requested' };
  } else if (kind === 'table') {
    if (event && (event.tablePackages || []).length) {
      const pkg = event.tablePackages.find((p) => p.id === packageId);
      if (!pkg) throw new Error('Choose a table package.');
      if (!packagesLeft(event, pkg.id)) throw new Error(`${pkg.name} is sold out.`);
      price = priceSummary(event, 1, { kind, packageId });
      booking = { ...booking, packageId: pkg.id, packageName: pkg.name, partySize: pkg.guests, quantity: 1, ...price, status: 'confirmed' };
    } else {
      if (!venueId) throw new Error('Choose a venue for your table.');
      const size = Number(partySize);
      if (!TABLE_SIZES.includes(size)) throw new Error('Choose a table size.');
      if (!booking.date || booking.date < todayISO()) throw new Error('Choose a date from today onwards.');
      if (!event && !TABLE_TIMES.includes(booking.time)) throw new Error('Choose a time.');
      booking = { ...booking, partySize: size, total: 0, known: false, status: 'requested' };
    }
  } else {
    throw new Error('Choose a ticket or a table.');
  }

  if (price && needsPayment(price)) {
    const method = getMethod(user.id, methodId);
    if (!method) throw new Error('Choose a payment method, or add one in your Wallet.');
    booking = { ...booking, methodId, methodLabel: methodLabel(method), paid: true };
  }
  delete booking.codeId;
  if (price && price.codeId) { booking.discountCode = String(discountCode).trim().toUpperCase(); markCodeUsed(price.codeId); }

  booking.history = [{ status: booking.status, at: booking.createdAt }];
  saveAll([booking, ...all()]);

  if (booking.paid) {
    const what = kind === 'table' ? booking.packageName : `${booking.quantity} × ${booking.ticketTypeName || 'ticket'}`;
    addTransaction(user.id, { type: 'payment', amount: booking.total, methodId, reference: booking.reference, description: `${what} · ${booking.title}` });
  }
  notify({
    to: user.id,
    type: 'booking',
    title: booking.status === 'confirmed' ? `Booking confirmed: ${booking.title}` : `Request sent: ${booking.title}`,
    body: booking.status === 'confirmed' ? `Your booking code is ${booking.reference}.` : "We'll notify you when the venue responds.",
  });
  const label = kind === 'ticket' ? `${booking.quantity} × ${booking.ticketTypeName || 'ticket'}` : booking.packageName || `table for ${booking.partySize}`;
  const ownerId = venueId ? ownerOfVenue(venueId) : null;
  const recipients = new Set([ownerId, booking.organizerId].filter(Boolean));
  recipients.forEach((to) => notify({
    to,
    type: 'booking',
    title: booking.status === 'requested' ? `New table request: ${booking.title}` : `New sale: ${booking.title}`,
    body: `${user.name} · ${label}${booking.paid ? ` · ${money(booking.total)}` : ''}`,
  }));
  return booking;
}

/* ----- Reading ----- */

export async function listBookings({ userId = '', venueId = '', eventId = null, organizerId = '', venueIds = null } = {}) {
  return all().filter((b) => (!userId || b.userId === userId)
    && (!venueId || b.venueId === venueId)
    && (!venueIds || venueIds.includes(b.venueId))
    && (!organizerId || b.organizerId === organizerId)
    && (eventId === null || b.eventId === Number(eventId)));
}

export async function getBooking(reference) {
  return all().find((b) => b.reference === reference) || null;
}

/* ----- Status changes ----- */

/** Low-level status change with history and a notification to the guest. */
export async function setBookingStatus(reference, status, { by, reason = '', silent = false } = {}) {
  const list = all();
  const booking = list.find((b) => b.reference === reference);
  if (!booking) throw new Error('Booking not found.');
  const at = new Date().toISOString();
  const updated = { ...booking, status, reason, history: [...(booking.history || []), { status, at, by: by ? by.id : null }] };
  if (status === 'checked-in') updated.checkedInAt = at;
  saveAll(list.map((b) => (b.reference === reference ? updated : b)));
  if (!silent && (!by || by.id !== booking.userId)) {
    notify({ to: booking.userId, type: 'booking', title: `${STATUS_LABELS[status] || status}: ${booking.title}`, body: status === 'confirmed' ? `Your booking code is ${booking.reference}.` : reason });
  }
  return updated;
}

/** Who may act on a booking: the event's organizer, the venue's owner, or an admin. */
export function canManageBooking(user, booking) {
  if (!user || !booking) return false;
  if (hasCapability(user, 'approvals.decide')) return true;
  if (booking.organizerId && booking.organizerId === user.id) return true;
  return !!booking.venueId && ownerOfVenue(booking.venueId) === user.id;
}

const TRANSITIONS = {
  accept: { from: ['requested'], to: 'confirmed', toast: 'Booking accepted' },
  decline: { from: ['requested'], to: 'declined', toast: 'Booking declined' },
  'check-in': { from: ['confirmed'], to: 'checked-in', toast: 'Checked in' },
  'no-show': { from: ['confirmed'], to: 'no-show', toast: 'Marked as no-show' },
};

/** Venue / organizer actions: accept, decline (needs a reason), check-in, no-show. */
export async function respondToBooking(user, reference, action, { reason = '' } = {}) {
  const booking = await getBooking(reference);
  const step = TRANSITIONS[action];
  if (!booking || !step) throw new Error('Booking not found.');
  if (!canManageBooking(user, booking)) throw new Error("You can't manage this booking.");
  if (booking.status === 'checked-in' && action === 'check-in') {
    const at = booking.checkedInAt ? new Date(booking.checkedInAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
    throw new Error(`Already checked in${at ? ` at ${at}` : ''}.`);
  }
  if (!step.from.includes(booking.status)) throw new Error(`This booking is ${STATUS_LABELS[booking.status].toLowerCase()}, so it can't be changed that way.`);
  if (action === 'decline' && !reason.trim()) throw new Error('Give the guest a reason.');
  const updated = await setBookingStatus(reference, step.to, { by: user, reason: reason.trim(), silent: action === 'check-in' });
  logAction(user, `booking.${action}`, `${booking.reference} · ${booking.title}`, reason);
  return updated;
}

/** Find a booking by the code a guest shows at the door, within an event or a venue. */
export async function findForCheckIn(code, { eventId = null, venueIds = null } = {}) {
  const value = String(code || '').trim().toUpperCase();
  if (!value) throw new Error('Enter the booking code.');
  const booking = all().find((b) => b.reference.toUpperCase() === value);
  if (!booking) throw new Error('No booking has that code. Check it and try again.');
  if (eventId !== null && booking.eventId !== Number(eventId)) throw new Error('That code is for a different event.');
  if (venueIds && !venueIds.includes(booking.venueId)) throw new Error('That code is for a different venue.');
  return booking;
}

/** Cancel with a refund to the guest's payment method (used when an event is cancelled). */
export async function cancelWithRefund(reference, { by, reason }) {
  const booking = await getBooking(reference);
  if (!booking || !['requested', 'confirmed'].includes(booking.status)) return null;
  const updated = await setBookingStatus(reference, 'cancelled', { by, reason });
  if (booking.paid) {
    addTransaction(booking.userId, { type: 'refund', amount: -booking.total, methodId: booking.methodId, reference, description: `Refund · ${booking.title}` });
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
  const others = new Set([booking.venueId ? ownerOfVenue(booking.venueId) : null, booking.organizerId].filter(Boolean));
  others.forEach((to) => notify({ to, type: 'booking', title: `Guest cancelled: ${booking.title}`, body: `${booking.userName} · ${booking.reference}` }));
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

/** What the organizer / owner keeps from a paid booking: price minus discount (the fee is the platform's). */
export function netAmount(b) {
  if (!b.paid || !['confirmed', 'checked-in', 'no-show'].includes(b.status)) return 0;
  return (b.subtotal || 0) - (b.discount || 0);
}
