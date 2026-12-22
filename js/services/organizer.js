/**
 * Organizer actions on events: create and edit, submit for approval, withdraw,
 * cancel (with refunds), hosting requests to venue owners, and sales figures.
 *
 *   draft ──submit──▶ pending ──admin approves──▶ live ──▶ (past by date)
 *     ▲                 │  └──admin rejects──▶ rejected ──edit──▶ draft
 *     └────withdraw─────┘                         live ──cancel──▶ cancelled
 *
 * DEMO: stored on this device. BACKEND TODO: /organizer/events API.
 */
import { todayISO } from '../core/format.js';
import { organizerEventsRaw, saveOrganizerEvents, nextEventId, getEvent, displayStatus } from './events.js';
import { getVenueSync, ownerOfVenue } from './venues.js';
import { submitForApproval, withdrawApproval } from './approvals.js';
import { listBookings, cancelWithRefund, netAmount, ACTIVE_STATUSES, ticketsSold, packagesSold } from './bookings.js';
import { notify } from './notifications.js';
import { logAction } from './audit.js';

const TIME = /^\d{2}:\d{2}$/;

function find(user, id) {
  const event = organizerEventsRaw().find((e) => e.id === Number(id));
  if (!event) throw new Error('Event not found.');
  if (event.ownerId !== user.id) throw new Error('Only the organizer can change this event.');
  return event;
}

function update(id, patch) {
  saveOrganizerEvents(organizerEventsRaw().map((e) => (e.id === Number(id) ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e)));
}

const cleanRows = (rows, fields) => (rows || [])
  .map((r, i) => ({ ...r, id: r.id || `${fields}-${Date.now().toString(36)}-${i}` }))
  .filter((r) => String(r.name || '').trim());

/** Problems that stop an event from being submitted (field → message). */
export function eventProblems(data, { today = todayISO() } = {}) {
  const p = {};
  if (String(data.title || '').trim().length < 4) p.title = 'Give the event a title (at least 4 characters).';
  if (!data.category) p.category = 'Choose a category.';
  if (!data.date) p.date = 'Choose the date.';
  else if (data.date < today) p.date = 'Choose today or a later date.';
  if (!TIME.test(data.startTime || '')) p.startTime = 'Choose a start time.';
  if (!data.venueId) p.venueId = 'Choose a venue, or "Somewhere else".';
  if (data.venueId === 'custom' && String(data.venueName || '').trim().length < 3) p.venueName = 'Name the place.';
  if (String(data.description || '').trim().length < 20) p.description = 'Describe the event in at least 20 characters.';
  if (!(data.ticketTypes || []).length) p.ticketTypes = 'Add at least one ticket type (it can be free).';
  return p;
}

function normalise(data) {
  const venue = data.venueId && data.venueId !== 'custom' ? getVenueSync(data.venueId) : null;
  return {
    title: String(data.title || '').trim(),
    category: data.category,
    date: data.date,
    startTime: data.startTime,
    endTime: data.endTime || '',
    venueId: venue ? venue.id : null,
    venueName: venue ? '' : String(data.venueName || '').trim(),
    area: venue ? venue.area : data.area || '',
    description: String(data.description || '').trim(),
    coverName: data.coverName || '',
    ticketTypes: cleanRows(data.ticketTypes, 'tt').map((t) => ({ id: t.id, name: String(t.name).trim(), price: Math.max(0, Number(t.price) || 0), qty: Math.max(1, Number(t.qty) || 1) })),
    tablePackages: cleanRows(data.tablePackages, 'tp').map((t) => ({ id: t.id, name: String(t.name).trim(), price: Math.max(0, Number(t.price) || 0), guests: Math.max(1, Number(t.guests) || 1), qty: Math.max(1, Number(t.qty) || 1) })),
  };
}

/** Create (no id) or update an event. New events start as drafts. */
export async function saveEvent(user, data, id = null) {
  const clean = normalise(data);
  if (clean.title.length < 4) throw new Error('Give the event a title (at least 4 characters).');
  if (!id) {
    const event = { id: nextEventId(), ownerId: user.id, status: 'draft', hostStatus: '', createdAt: new Date().toISOString(), ...clean };
    saveOrganizerEvents([event, ...organizerEventsRaw()]);
    logAction(user, 'event.create', event.title);
    return event;
  }
  const event = find(user, id);
  if (event.status === 'pending') throw new Error('This event is waiting for review. Withdraw it to make changes.');
  if (event.status === 'cancelled') throw new Error('Cancelled events can’t be edited.');
  const sold = ticketsSold(event.id);
  for (const type of event.ticketTypes || []) {
    const kept = clean.ticketTypes.find((t) => t.id === type.id);
    if (sold[type.id] && !kept) throw new Error(`${type.name} has sales, so it can't be removed.`);
    if (kept && sold[type.id] && kept.qty < sold[type.id]) throw new Error(`${type.name}: ${sold[type.id]} already sold, so the quantity can't go below that.`);
  }
  const pkgSold = packagesSold(event.id);
  for (const pkg of event.tablePackages || []) {
    if (pkgSold[pkg.id] && !clean.tablePackages.some((t) => t.id === pkg.id)) throw new Error(`${pkg.name} has sales, so it can't be removed.`);
  }
  const patch = { ...clean };
  if (event.status === 'rejected') Object.assign(patch, { status: 'draft', reason: '' });
  if (event.venueId !== clean.venueId) patch.hostStatus = '';
  update(id, patch);
  if (event.status === 'live') {
    notify({ to: 'role:admin', type: 'approval', title: `Live event edited: ${clean.title}`, body: `${user.name} changed a published event. Review it if needed.` });
  }
  logAction(user, 'event.update', clean.title, event.status);
  return { ...event, ...patch };
}

export async function submitEvent(user, id) {
  const event = find(user, id);
  if (!['draft', 'rejected'].includes(event.status)) throw new Error('Only drafts can be submitted.');
  const problems = eventProblems(event.venueId ? event : { ...event, venueId: 'custom' });
  const first = Object.values(problems)[0];
  if (first) throw new Error(`Finish the event first: ${first}`);
  const hostOwner = event.venueId ? ownerOfVenue(event.venueId) : null;
  const hostStatus = hostOwner && hostOwner !== user.id ? (event.hostStatus === 'accepted' ? 'accepted' : 'requested') : '';
  update(id, { status: 'pending', reason: '', hostStatus, submittedAt: new Date().toISOString() });
  await submitForApproval({ type: 'event', subjectId: event.id, title: event.title, submittedBy: user, data: { date: event.date, venue: event.venueId || event.venueName } });
  if (hostStatus === 'requested') {
    notify({ to: hostOwner, type: 'booking', title: `Hosting request: ${event.title}`, body: `${user.organization || user.name} wants to hold this event at your venue on ${event.date}.` });
  }
  logAction(user, 'event.submit', event.title);
}

export async function withdrawEvent(user, id) {
  const event = find(user, id);
  if (event.status !== 'pending') throw new Error('Only events waiting for review can be withdrawn.');
  update(id, { status: 'draft' });
  await withdrawApproval('event', event.id);
  logAction(user, 'event.withdraw', event.title);
}

export async function deleteEvent(user, id) {
  const event = find(user, id);
  if (!['draft', 'rejected'].includes(event.status)) throw new Error('Only drafts can be deleted. Cancel a live event instead.');
  saveOrganizerEvents(organizerEventsRaw().filter((e) => e.id !== event.id));
  logAction(user, 'event.delete', event.title);
}

/** Cancel a live event: every active booking is cancelled and paid ones refunded. */
export async function cancelEvent(user, id, reason) {
  const event = find(user, id);
  if (event.status !== 'live') throw new Error('Only live events can be cancelled.');
  if (!String(reason || '').trim()) throw new Error('Tell your guests why.');
  update(id, { status: 'cancelled', reason: reason.trim() });
  const bookings = await listBookings({ eventId: event.id });
  let refunded = 0;
  for (const b of bookings) {
    if (await cancelWithRefund(b.reference, { by: user, reason: `Event cancelled: ${reason.trim()}` })) refunded += 1;
  }
  const owner = event.venueId ? ownerOfVenue(event.venueId) : null;
  if (owner && owner !== user.id) notify({ to: owner, type: 'warning', title: `Event cancelled: ${event.title}`, body: reason.trim() });
  logAction(user, 'event.cancel', event.title, `${refunded} bookings refunded`);
  return refunded;
}

/** Called by the approvals service when an admin decides on an event. */
export async function applyDecision(item) {
  const approved = item.status === 'approved';
  update(item.subjectId, approved ? { status: 'live', publishedAt: new Date().toISOString(), reason: '' } : { status: 'rejected', reason: item.reason });
}

/** The venue owner accepts or declines hosting an organizer's event. */
export async function respondToHosting(owner, eventId, accept, reason = '') {
  const event = organizerEventsRaw().find((e) => e.id === Number(eventId));
  if (!event || !event.venueId || ownerOfVenue(event.venueId) !== owner.id) throw new Error('Event not found at your venue.');
  if (!accept && !reason.trim()) throw new Error('Give the organizer a reason.');
  update(event.id, { hostStatus: accept ? 'accepted' : 'declined', hostReason: reason.trim() });
  notify({ to: event.ownerId, type: accept ? 'success' : 'warning', title: `${getVenueSync(event.venueId).name} ${accept ? 'confirmed' : 'declined'} hosting ${event.title}`, body: accept ? 'The venue is expecting you.' : `Reason: ${reason.trim()}` });
  logAction(owner, accept ? 'hosting.accept' : 'hosting.decline', event.title, reason);
}

/* ----- Figures ----- */

/** Sales and attendance for one hydrated event. Seeded demo sales count as `demo`. */
export async function eventStats(event) {
  const bookings = (await listBookings({ eventId: event.id })).filter((b) => ACTIVE_STATUSES.includes(b.status) || b.status === 'no-show');
  const tickets = bookings.filter((b) => b.kind === 'ticket');
  const capacity = (event.ticketTypes || []).reduce((s, t) => s + t.qty, 0);
  const sold = tickets.reduce((s, b) => s + (b.quantity || 0), 0) + (event.demoSales ? event.demoSales.tickets : 0);
  const people = (b) => (b.kind === 'ticket' ? b.quantity || 0 : b.partySize || 0);
  return {
    bookings,
    sold,
    capacity,
    tables: bookings.filter((b) => b.kind === 'table').length,
    checkedIn: bookings.filter((b) => b.status === 'checked-in').reduce((s, b) => s + people(b), 0),
    expected: bookings.filter((b) => ['confirmed', 'checked-in'].includes(b.status)).reduce((s, b) => s + people(b), 0),
    gross: bookings.reduce((s, b) => s + (b.paid ? b.subtotal || 0 : 0), 0) + (event.demoSales ? event.demoSales.gross : 0),
    discounts: bookings.reduce((s, b) => s + (b.paid ? b.discount || 0 : 0), 0),
    net: bookings.reduce((s, b) => s + netAmount(b), 0) + (event.demoSales ? event.demoSales.gross : 0),
    demo: !!event.demoSales,
    status: displayStatus(event),
  };
}

export async function getOwnEvent(user, id) {
  const event = await getEvent(id, { any: true });
  return event && event.ownerId === user.id ? event : null;
}
