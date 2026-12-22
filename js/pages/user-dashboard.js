/**
 * General user dashboard: greeting, quick actions, active ride, upcoming
 * bookings, saved events, picks for your interests, and the event rails.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { shortDate } from '../core/format.js';
import { getSeason } from '../core/preferences.js';
import { listEvents, isPast, byDate } from '../services/events.js';
import { listBookings, isUpcomingBooking } from '../services/bookings.js';
import { listSavedIds } from '../services/saved.js';
import { activeTripFor, TRIP_LABELS } from '../services/rides.js';
import { getSettings } from '../services/settings.js';
import { isEnabled } from '../services/platform.js';
import { eventCard, bindEventCardActions } from '../components/event-card.js';
import { eventRails } from '../components/event-rails.js';
import { bookingCard } from '../components/booking-card.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { loadingBlock, errorBlock } from '../components/data-table.js';
import { mountNotificationList } from '../components/notification-list.js';

let events = [];

function rideWidget(user) {
  if (!isEnabled('rideMeHome')) return '';
  const trip = activeTripFor(user.id);
  return html`
    <section class="panel ride-widget" aria-labelledby="ride-w-title">
      <h2 id="ride-w-title">🚗 Ride Me Home</h2>
      ${trip
        ? html`<p>${statusPill(trip.status === 'searching' ? 'pending' : 'active', TRIP_LABELS[trip.status])} ${trip.from} → ${trip.to}${trip.driverName ? html` · <b>${trip.driverName}</b>` : ''}</p>
               <a class="btn btn-amber btn-sm" href="${url('user/rides')}">Open live trip →</a>`
        : html`<p class="small">A verified driver drives you home in your own car — or book a private cab.</p>
               <a class="btn btn-dark btn-sm" href="${url('user/rides')}">Request a ride</a>`}
    </section>`;
}

async function draw(user) {
  const root = $('#dash-root');
  render(root, loadingBlock('Loading your night…'));
  try {
    events = (await listEvents()).sort(byDate);
    const bookings = (await listBookings({ userId: user.id })).filter((b) => isUpcomingBooking(b)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const saved = listSavedIds().map((id) => events.find((e) => e.id === id)).filter(Boolean);
    const prefs = getSettings(user.id).preferences || {};
    const interests = Array.isArray(prefs.interests) ? prefs.interests : [];
    const forYou = interests.length ? events.filter((e) => !isPast(e) && interests.includes(e.category)).slice(0, 3) : [];

    render(root, html`
      <p class="lead">Byabereyehe? Here's your night in Kigali.</p>
      <div class="quick-grid">
        <a class="quick-tile" href="${url('events')}"><span aria-hidden="true">🎟️</span>Find events</a>
        <a class="quick-tile" href="${url('venues')}"><span aria-hidden="true">🍽️</span>Book a table</a>
        ${isEnabled('rideMeHome') ? html`<a class="quick-tile" href="${url('user/rides')}"><span aria-hidden="true">🚗</span>Ride Me Home</a>` : ''}
        <a class="quick-tile" href="${url('user/saved')}"><span aria-hidden="true">🗳️</span>Plan with friends</a>
      </div>

      <div class="dash-cols">
        <div class="stack-lg">
          ${rideWidget(user)}
          <section class="panel" aria-labelledby="up-title">
            <div class="panel-head"><h2 id="up-title">Upcoming bookings</h2><a href="${url('user/bookings')}">All bookings →</a></div>
            ${bookings.length ? bookings.slice(0, 3).map((b) => bookingCard(b, { compact: true })) : emptyState({ title: 'No upcoming bookings', text: 'Book a ticket or a table from any event or venue.', action: html`<a class="btn btn-amber btn-sm" href="${url('events')}">Find events</a>` })}
          </section>
        </div>
        <div class="stack-lg">
          <section class="panel" aria-labelledby="saved-w-title">
            <div class="panel-head"><h2 id="saved-w-title">Saved events</h2><a href="${url('user/saved')}">Saved &amp; groups →</a></div>
            ${saved.length
              ? html`<ul class="link-list">${saved.slice(0, 4).map((e) => html`<li><a href="${url('event', { id: e.id })}">${e.title}</a><span class="small">${shortDate(e.date)} · ${e.venueName}${isPast(e) ? ' · ended' : ''}</span></li>`)}</ul>`
              : emptyState({ title: 'Nothing saved yet', text: 'Tap ♥ on any event to keep it here.' })}
          </section>
          <section class="panel" aria-labelledby="notif-w-title">
            <h2 id="notif-w-title" class="visually-hidden">Notifications</h2>
            <div id="dash-notifications"></div>
          </section>
        </div>
      </div>

      ${forYou.length ? html`
        <section aria-labelledby="foryou-title">
          <div class="rail-head"><h2 id="foryou-title">Picked for you</h2><span>From your interests: ${interests.join(', ')}</span><a href="${url('user/settings')}#preferences">Edit interests</a></div>
          <div class="rail">${forYou.map((e) => eventCard(e))}</div>
        </section>` : ''}

      <div id="rails">${eventRails(events, getSeason())}</div>`);
    mountNotificationList($('#dash-notifications'), user, { limit: 4 });
  } catch (e) {
    render(root, errorBlock("Couldn't load your dashboard."));
  }
}

const ctx = initShell('user/dashboard');
if (ctx) {
  const { user } = ctx;
  $('#page-title').textContent = `Muraho, ${user.firstName}!`;
  draw(user);
  bindEventCardActions($('#dash-root'), () => events);
  $('#dash-root').addEventListener('click', (e) => { if (e.target.closest('[data-action="retry"]')) draw(user); });
  window.addEventListener('app:preferences', (e) => {
    if (e.detail.season && $('#rails')) render($('#rails'), eventRails(events, e.detail.season));
  });
}
