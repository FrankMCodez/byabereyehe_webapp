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
import { toast } from '../components/toast.js';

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
  const rideHref = user && user.role === 'user' ? url('user/rides', { from: venue.name }) : url('ride', { from: venue.name });
  const saveBtn = () => html`<button type="button" class="btn ${isVenueSaved(venue.id) ? 'btn-amber' : 'btn-outline'} btn-sm" data-action="save-venue" aria-pressed="${isVenueSaved(venue.id) ? 'true' : 'false'}">${isVenueSaved(venue.id) ? 'Saved ✓' : '♥ Save venue'}</button>`;

  render(root, html`
    <p class="crumb"><a href="${url('venues')}">Venues</a> › <b>${venue.name}</b></p>
    <div class="two-col">
      <article class="detail">
        <span class="badge badge-cat">${venue.category}</span>
        <h1>${venue.name}</h1>
        <p class="meta meta-lg">📍 ${venue.area} · ${venue.handles}</p>
        <p class="body-text">${venue.about}</p>
        <div class="row">
          <span id="save-slot">${saveBtn()}</span>
          <a class="btn btn-outline btn-sm" href="${url('map', { venue: venue.id })}">🗺️ Show on map</a>
          ${isEnabled('rideMeHome') ? html`<a class="btn btn-dark btn-sm" href="${rideHref}">🚗 Ride home from here</a>` : ''}
        </div>
        <p class="small mt-2">Map position is approximate (neighbourhood level), not an exact address.</p>
      </article>
      <div>${tableRequestPanel(venue, user)}</div>
    </div>

    <section aria-labelledby="on-title">
      <div class="rail-head"><h2 id="on-title">What's on</h2><span>${upcoming.length ? `${upcoming.length} upcoming` : 'No upcoming listings'}</span></div>
      <div class="grid">${upcoming.length ? upcoming.map((e) => eventCard(e, { showVenue: false })) : emptyState({ title: 'Nothing listed yet', text: 'New nights appear here as soon as the venue publishes them.' })}</div>
    </section>

    ${past.length ? html`
      <section aria-labelledby="past-title">
        <div class="rail-head"><h2 id="past-title">Recently</h2><span>Past listings</span></div>
        <div class="grid">${past.map((e) => eventCard(e, { showVenue: false }))}</div>
      </section>` : ''}`);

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
