/**
 * Business owner services: offers, reviews, staff and earnings for the venues
 * an owner runs. Table bookings themselves live in services/bookings.js.
 * DEMO: stored on this device; seeded content is labelled demo.
 * BACKEND TODO: /business API.
 */
import { DEMO_OFFERS, DEMO_REVIEWS, DEMO_BUSINESS_EARNINGS, STAFF_ROLES } from '../data/business.js';
import { storage } from '../core/storage.js';
import { todayISO, addDays } from '../core/format.js';
import { listOwnedVenues, ownerOfVenue, getVenueSync } from './venues.js';
import { listBookings } from './bookings.js';
import { notify } from './notifications.js';
import { logAction } from './audit.js';

const seeded = (key, seed) => {
  const list = storage.get(key);
  return Array.isArray(list) ? list : seed.map((x) => ({ ...x }));
};

/* ----- Offers ----- */

export async function listOffers({ venueId = '', ownerId = '', activeOnly = false } = {}) {
  const today = todayISO();
  return seeded('offers', DEMO_OFFERS).filter((o) => (!venueId || o.venueId === venueId)
    && (!ownerId || o.ownerId === ownerId)
    && (!activeOnly || (o.active && (!o.validUntil || o.validUntil >= today))));
}

export async function saveOffer(user, data, id = null) {
  if (ownerOfVenue(data.venueId) !== user.id) throw new Error('Choose one of your venues.');
  if (String(data.title || '').trim().length < 3) throw new Error('Give the offer a title.');
  const list = seeded('offers', DEMO_OFFERS);
  const clean = { venueId: data.venueId, title: data.title.trim(), details: String(data.details || '').trim(), days: data.days || [], validUntil: data.validUntil || '', active: data.active !== false };
  if (id) {
    storage.set('offers', list.map((o) => (o.id === id && o.ownerId === user.id ? { ...o, ...clean } : o)));
  } else {
    storage.set('offers', [{ id: `of-${Date.now().toString(36)}`, ownerId: user.id, ...clean }, ...list]);
  }
  logAction(user, id ? 'offer.update' : 'offer.create', clean.title);
}

export async function setOfferActive(user, id, active) {
  storage.set('offers', seeded('offers', DEMO_OFFERS).map((o) => (o.id === id && o.ownerId === user.id ? { ...o, active } : o)));
}

export async function deleteOffer(user, id) {
  storage.set('offers', seeded('offers', DEMO_OFFERS).filter((o) => !(o.id === id && o.ownerId === user.id)));
  logAction(user, 'offer.delete', id);
}

/* ----- Reviews ----- */

export async function listReviews(venueId) {
  return seeded('reviews', DEMO_REVIEWS).filter((r) => r.venueId === venueId).sort((a, b) => b.date.localeCompare(a.date));
}

export async function listReviewsForOwner(ownerId) {
  const venues = (await listOwnedVenues(ownerId)).map((v) => v.id);
  return seeded('reviews', DEMO_REVIEWS).filter((r) => venues.includes(r.venueId)).sort((a, b) => b.date.localeCompare(a.date));
}

export function averageRating(reviews) {
  if (!reviews.length) return null;
  return Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10;
}

export async function replyToReview(user, id, text) {
  const list = seeded('reviews', DEMO_REVIEWS);
  const review = list.find((r) => r.id === id);
  if (!review || ownerOfVenue(review.venueId) !== user.id) throw new Error('Review not found.');
  if (String(text || '').trim().length < 2) throw new Error('Write a reply first.');
  storage.set('reviews', list.map((r) => (r.id === id ? { ...r, reply: text.trim(), repliedAt: new Date().toISOString() } : r)));
  if (review.userId) notify({ to: review.userId, type: 'info', title: `${getVenueSync(review.venueId).name} replied to your review`, body: text.trim().slice(0, 120) });
  logAction(user, 'review.reply', review.author);
}

/** A General user who was checked in at the venue can leave one review per booking. */
export async function addReview(user, { venueId, rating, text, reference }) {
  const r = Number(rating);
  if (!(r >= 1 && r <= 5)) throw new Error('Choose a rating from 1 to 5 stars.');
  if (String(text || '').trim().length < 10) throw new Error('Write at least 10 characters.');
  const list = seeded('reviews', DEMO_REVIEWS);
  if (list.some((x) => x.reference === reference)) throw new Error('You already reviewed this visit.');
  const parts = user.name.split(' ');
  const review = { id: `rv-${Date.now().toString(36)}`, venueId, userId: user.id, reference, author: `${parts[0]} ${parts[1] ? `${parts[1][0]}.` : ''}`.trim(), rating: r, date: todayISO(), text: text.trim(), reply: '' };
  storage.set('reviews', [review, ...list]);
  notify({ to: ownerOfVenue(venueId), type: 'info', title: `New ${r}★ review`, body: text.trim().slice(0, 120) });
  return review;
}

/* ----- Staff ----- */

export async function listStaff(ownerId) {
  return (storage.get('staff', []) || []).filter((s) => s.ownerId === ownerId);
}

export async function inviteStaff(user, { name, contact, role, permissions }) {
  if (String(name || '').trim().length < 2) throw new Error('Enter their name.');
  if (!STAFF_ROLES.some((r) => r.value === role)) throw new Error('Choose a role.');
  const list = storage.get('staff', []) || [];
  if (list.some((s) => s.ownerId === user.id && s.contact === contact)) throw new Error('Someone with that number is already on your team.');
  const member = { id: `st-${Date.now().toString(36)}`, ownerId: user.id, name: name.trim(), contact, role, permissions, status: 'invited', invitedAt: new Date().toISOString() };
  storage.set('staff', [member, ...list]);
  logAction(user, 'staff.invite', member.name, role);
  return member;
}

export async function removeStaff(user, id) {
  storage.set('staff', (storage.get('staff', []) || []).filter((s) => !(s.id === id && s.ownerId === user.id)));
  logAction(user, 'staff.remove', id);
}

/* ----- Earnings ----- */

/** Monday of the week containing iso. */
export function weekStart(iso) {
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return addDays(iso, -((day + 6) % 7));
}

/**
 * Weekly earnings: the demo history plus this week's spend estimated from
 * checked-in tables (guests × the average spend the owner set) and ticket
 * sales at the owner's venues.
 */
export async function businessEarnings(ownerId) {
  const venues = await listOwnedVenues(ownerId);
  const ids = venues.map((v) => v.id);
  const bookings = await listBookings({ venueIds: ids });
  const avg = Object.fromEntries(venues.map((v) => [v.id, Number(v.avgSpend) || 0]));
  const weeks = {};
  bookings.forEach((b) => {
    let amount = 0;
    if (b.kind === 'table' && b.status === 'checked-in' && !b.paid) amount = (b.partySize || 0) * (avg[b.venueId] || 0);
    if (b.paid && b.organizerId === ownerId) amount = (b.subtotal || 0) - (b.discount || 0);
    if (!amount) return;
    const w = weekStart(b.date || todayISO());
    weeks[w] = weeks[w] || { week: w, bookings: 0, amount: 0 };
    weeks[w].bookings += 1;
    weeks[w].amount += amount;
  });
  const history = ownerId === 'u-business' ? DEMO_BUSINESS_EARNINGS.map((w) => ({ ...w, demo: true })) : [];
  const merged = [...history.filter((h) => !weeks[h.week]), ...Object.values(weeks)].sort((a, b) => a.week.localeCompare(b.week));
  return merged;
}
