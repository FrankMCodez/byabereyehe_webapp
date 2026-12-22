/**
 * Venue profile (?id=): about, what's on, map and ride links.
 */
import { initPage } from '../app.js';
import { APP } from '../config.js';
import { html, render, $ } from '../core/dom.js';
import { url, param } from '../core/router.js';
import { getVenue } from '../services/venues.js';
import { listEventsAtVenue, isPast, byDate } from '../services/events.js';
import { eventCard, bindEventCardActions } from '../components/event-card.js';
import { emptyState } from '../components/empty-state.js';

async function main() {
  if (!initPage('venue')) return;
  const root = $('#venue-root');
  const venue = await getVenue(param('id'));
  if (!venue) {
    render(root, emptyState({
      title: "We couldn't find that venue",
      action: html`<a class="btn btn-amber" href="${url('venues')}">All venues</a>`,
    }));
    return;
  }
  document.title = `${venue.name} · ${APP.name}`;
  const events = (await listEventsAtVenue(venue.id)).sort(byDate);
  const upcoming = events.filter((e) => !isPast(e));
  const past = events.filter((e) => isPast(e));

  render(root, html`
    <p class="crumb"><a href="${url('venues')}">Venues</a> › <b>${venue.name}</b></p>
    <article class="detail">
      <span class="badge badge-cat">${venue.category}</span>
      <h1>${venue.name}</h1>
      <p class="meta" style="font-size:15px">📍 ${venue.area} · ${venue.handles}</p>
      <p style="line-height:1.6">${venue.about}</p>
      <div class="row">
        <a class="btn btn-outline btn-sm" href="${url('map', { venue: venue.id })}">🗺️ Show on map</a>
        <a class="btn btn-dark btn-sm" href="${url('ride', { from: venue.name })}">🚗 Ride home from here</a>
      </div>
      <p class="small mt-2">Map position is approximate (neighbourhood level), not an exact address.</p>
    </article>

    <section aria-labelledby="on-title">
      <div class="rail-head"><h2 id="on-title">What's on</h2><span>${upcoming.length ? `${upcoming.length} upcoming` : 'No upcoming listings'}</span></div>
      <div class="grid">${upcoming.length ? upcoming.map((e) => eventCard(e, { showVenue: false })) : emptyState({ title: 'Nothing listed yet', text: 'New nights appear here as soon as the venue publishes them.' })}</div>
    </section>

    ${past.length ? html`
      <section aria-labelledby="past-title">
        <div class="rail-head"><h2 id="past-title">Recently</h2><span>Past listings</span></div>
        <div class="grid">${past.map((e) => eventCard(e, { showVenue: false }))}</div>
      </section>` : ''}

    <section class="panel mt-3" aria-labelledby="schedule-title">
      <h2 id="schedule-title">Weekly schedule</h2>
      <p class="small">Regular nights (e.g. Wednesday, Friday, Saturday) will show here once the venue manages its schedule from the Business dashboard.</p>
    </section>`);

  bindEventCardActions(root, () => events);
}

main();
