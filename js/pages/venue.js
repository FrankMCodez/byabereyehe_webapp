/**
 * Venue profile (?id=): about, what's on, save, request a table, map and ride.
 */
import { initPage } from '../app.js';
import { APP } from '../config.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url, param } from '../core/router.js';
import { getVenue } from '../services/venues.js';
import { listEventsAtVenue, isPast, byDate } from '../services/events.js';
import { isVenueSaved, toggleSavedVenue } from '../services/saved.js';
import { isEnabled } from '../services/platform.js';
import { currentUser } from '../services/auth.js';
import { eventCard, bindEventCardActions } from '../components/event-card.js';
import { tableRequestPanel, bindBookingForm } from '../components/booking-form.js';
import { emptyState } from '../components/empty-state.js';
import { venueBadge } from '../components/source-badge.js';
import { DAYS } from '../data/business.js';
import { listOffers, listReviews, averageRating, addReview } from '../services/business.js';
import { listBookings } from '../services/bookings.js';
import { field, validateForm, rules } from '../components/form-field.js';
import { starsText, starInput } from '../components/stars.js';
import { toast } from '../components/toast.js';

function hoursList(venue) {
  const hours = venue.hours || {};
  if (!Object.keys(hours).length) return '';
  return html`<details class="hours"><summary>🕒 Opening hours</summary>
    <dl class="detail-list">${DAYS.map((d) => { const h = hours[d.key] || {}; return html`<div><dt>${d.label}</dt><dd>${h.closed || !h.open ? 'Closed' : `${h.open}–${h.close}`}</dd></div>`; })}</dl>
  </details>`;
}

function reviewCard(r) {
  return html`<article class="panel review">
    <div class="panel-head"><h3>${r.author}</h3><span class="small">${starsText(r.rating)} · ${r.date}</span></div>
    <p>${r.text}</p>
    ${r.reply ? html`<p class="review-reply"><b>Reply from the venue:</b> ${r.reply}</p>` : ''}
  </article>`;
}

async function main() {
  if (!initPage('venue')) return;
  const root = $('#venue-root');
  const user = currentUser();
  const venue = await getVenue(param('id'));
  if (!venue) {
    render(root, emptyState({ title: "We couldn't find that venue", action: html`<a class="btn btn-amber" href="${url('venues')}">All venues</a>` }));
    return;
  }
  document.title = `${venue.name} · ${APP.name}`;
  const events = (await listEventsAtVenue(venue.id)).sort(byDate);
  const upcoming = events.filter((e) => !isPast(e));
  const past = events.filter((e) => isPast(e));
  const offers = await listOffers({ venueId: venue.id, activeOnly: true });
  const rideHref = user && user.role === 'user' ? url('user/rides', { from: venue.name }) : url('ride', { from: venue.name });
  const saveBtn = () => html`<button type="button" class="btn ${isVenueSaved(venue.id) ? 'btn-amber' : 'btn-outline'} btn-sm" data-action="save-venue" aria-pressed="${isVenueSaved(venue.id) ? 'true' : 'false'}">${isVenueSaved(venue.id) ? 'Saved ✓' : '♥ Save venue'}</button>`;

  render(root, html`
    <p class="crumb"><a href="${url('venues')}">Venues</a> › <b>${venue.name}</b></p>
    <div class="two-col">
      <article class="detail">
        ${venueBadge(venue)} <span class="badge badge-cat">${venue.category}</span>
        <h1>${venue.name}</h1>
        <p class="meta meta-lg">📍 ${venue.area} · ${venue.handles}</p>
        <p class="body-text">${venue.about}</p>
        <div class="row">
          <span id="save-slot">${saveBtn()}</span>
          <a class="btn btn-outline btn-sm" href="${url('map', { venue: venue.id })}">🗺️ Show on map</a>
          ${isEnabled('rideMeHome') ? html`<a class="btn btn-dark btn-sm" href="${rideHref}">🚗 Ride home from here</a>` : ''}
        </div>
        ${hoursList(venue)}
        <p class="small mt-2">Map position is approximate (neighbourhood level), not an exact address.</p>
      </article>
      <div>${tableRequestPanel(venue, user)}</div>
    </div>

    <section aria-labelledby="on-title">
      <div class="rail-head"><h2 id="on-title">What's on</h2><span>${upcoming.length ? `${upcoming.length} upcoming` : 'No upcoming listings'}</span></div>
      <div class="grid">${upcoming.length ? upcoming.map((e) => eventCard(e, { showVenue: false })) : emptyState({ title: 'Nothing listed yet', text: 'New nights appear here as soon as the venue publishes them.' })}</div>
    </section>

    ${offers.length ? html`
      <section aria-labelledby="offers-title">
        <div class="rail-head"><h2 id="offers-title">Offers</h2>${venue.demo ? html`<span class="demo-tag">Demo</span>` : ''}</div>
        <div class="grid">${offers.map((o) => html`<article class="card"><div class="card-top"><span class="badge badge-cat">🎉 Offer</span><h3>${o.title}</h3><p class="small">${o.details}</p>
          <div class="meta">${o.days.length ? DAYS.filter((d) => o.days.includes(d.key)).map((d) => d.label).join(', ') : 'Every day'}${o.validUntil ? ` · until ${o.validUntil}` : ''}</div></div></article>`)}</div>
      </section>` : ''}

    <section aria-labelledby="reviews-title" id="reviews"></section>

    ${past.length ? html`
      <section aria-labelledby="past-title">
        <div class="rail-head"><h2 id="past-title">Recently</h2><span>Past listings</span></div>
        <div class="grid">${past.map((e) => eventCard(e, { showVenue: false }))}</div>
      </section>` : ''}`);

  const drawReviews = async () => {
    const reviews = await listReviews(venue.id);
    const mine = user && user.role === 'user' ? (await listBookings({ userId: user.id, venueId: venue.id })).filter((b) => b.status === 'checked-in' && !reviews.some((r) => r.reference === b.reference)) : [];
    if (!reviews.length && !mine.length) { render($('#reviews'), ''); return; }
    const avg = averageRating(reviews);
    render($('#reviews'), html`
      <div class="rail-head"><h2 id="reviews-title">Reviews</h2><span>${avg ? html`${starsText(avg)} ${avg} · ${reviews.length} review${reviews.length === 1 ? '' : 's'}` : ''} ${reviews.some((r) => r.demo) ? html`<span class="demo-tag">Demo reviews</span>` : ''}</span></div>
      ${mine.length ? html`
        <form class="panel form" id="review-form" novalidate>
          <h3>How was your visit?</h3>
          <input type="hidden" name="reference" value="${mine[0].reference}">
          ${starInput('rating', 'Your rating')}
          ${field({ name: 'text', label: 'Your review', type: 'textarea', rows: 3, required: true })}
          <button class="btn btn-amber" type="submit">Post review</button>
        </form>` : ''}
      <div class="stack-lg">${reviews.map(reviewCard)}</div>`);
  };
  drawReviews();
  root.addEventListener('submit', async (e) => {
    if (e.target.id !== 'review-form') return;
    e.preventDefault();
    const data = validateForm(e.target, { rating: [rules.required('Choose a rating.')], text: [rules.required(), rules.minLength(10, 'Write at least 10 characters.')] });
    if (!data) return;
    try {
      await addReview(user, { venueId: venue.id, ...data });
      toast('Thanks — review posted');
      drawReviews();
    } catch (err) { toast(err.message); }
  });

  bindEventCardActions(root, () => events);
  bindBookingForm(root, { venue, user });
  onAction(root, {
    'save-venue'() {
      const now = toggleSavedVenue(venue.id);
      render($('#save-slot'), saveBtn());
      toast(now ? 'Venue saved ❤️' : 'Venue removed from saved');
    },
  });
}

main();
