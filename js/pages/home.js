/**
 * Home / Discover: hero, what's on tonight, this weekend and the season rail.
 */
import { initPage } from '../app.js';
import { html, render, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { todayISO, shortDate, plural } from '../core/format.js';
import { getSeason } from '../core/preferences.js';
import { listEvents, isPast, isOn, byDate } from '../services/events.js';
import { listVenues } from '../services/venues.js';
import { bindEventCardActions } from '../components/event-card.js';
import { eventRails } from '../components/event-rails.js';

const HERO = {
  festive: { pill: 'Muraho, Kigali! · December', title: html`Byabereyehe?<br><span>Where's the party tonight?</span>` },
  normal: { pill: 'Muraho, Kigali!', title: html`Muraho, Kigali!<br><span>Byabereyehe? — Where's it happening tonight?</span>` },
};

let events = [];

function renderHero(upcoming, venueCount) {
  const season = getSeason();
  $('#hero-pill').textContent = HERO[season].pill;
  render($('#hero-title'), HERO[season].title);

  const today = todayISO();
  render($('#next-up'), upcoming.slice(0, 2).map((e) => html`
    <a class="tonight-card" href="${url('event', { id: e.id })}">
      <b>${isOn(e, today) ? '🌙 Tonight' : `🗓️ ${shortDate(e.date)}`} · ${e.venue ? e.venue.short : e.venueName}</b>
      <span>${e.title} · ${e.priceLabel}</span>
    </a>`));

  render($('#hero-stats'), html`
    <span class="pill">${plural(upcoming.length, 'upcoming listing')}</span>
    <span class="pill">${plural(venueCount, 'venue')}</span>
    <span class="pill">Pay with MoMo &amp; Airtel</span>`);
}

async function main() {
  if (!initPage('home')) return;
  const [allEvents, venues] = await Promise.all([listEvents(), listVenues()]);
  events = allEvents.sort(byDate);
  const draw = () => {
    const upcoming = events.filter((e) => !isPast(e));
    renderHero(upcoming, venues.length);
    render($('#rails'), eventRails(events, getSeason()));
  };
  draw();
  bindEventCardActions($('#main'), () => events);
  window.addEventListener('app:preferences', (e) => { if (e.detail.season) draw(); });
}

main();
