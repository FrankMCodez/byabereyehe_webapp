/**
 * Home / Discover: hero, what's on tonight, this weekend and the season rail.
 */
import { initPage } from '../app.js';
import { html, render, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { todayISO, shortDate, weekendRange, plural } from '../core/format.js';
import { getSeason } from '../core/preferences.js';
import { listEvents, isPast, isOn, isThisWeekend, isFestive, byDate } from '../services/events.js';
import { listVenues } from '../services/venues.js';
import { eventCard, bindEventCardActions } from '../components/event-card.js';

const HERO = {
  festive: { pill: 'Muraho, Kigali! · December', title: html`Byabereyehe?<br><span>Where's the party tonight?</span>` },
  normal: { pill: 'Muraho, Kigali!', title: html`Muraho, Kigali!<br><span>Byabereyehe? — Where's it happening tonight?</span>` },
};

let events = [];

function rail(id, list, emptyText) {
  render($(id), list.length
    ? list.map((e) => eventCard(e))
    : html`<p class="small">${emptyText} <a href="${url('events')}">See all upcoming events →</a></p>`);
}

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

function renderRails(upcoming) {
  const today = todayISO();
  const { start, end } = weekendRange(today);
  const festive = getSeason() === 'festive';

  rail('#rail-tonight', events.filter((e) => isOn(e, today)), 'Nothing listed for tonight yet.');
  $('#weekend-sub').textContent = `${shortDate(start)} – ${shortDate(end)} · Parties, throwbacks & live music`;
  rail('#rail-weekend', upcoming.filter((e) => isThisWeekend(e, today)), 'Nothing listed for this weekend yet.');

  $('#season-title').textContent = festive ? 'Christmas in Kigali' : 'Coming up';
  $('#season-sub').textContent = festive ? 'Noheli i Kigali · festive dinners, brunches and markets' : 'The next events on the calendar';
  rail('#rail-season',
    festive ? upcoming.filter(isFestive) : upcoming.filter((e) => !isFestive(e)).slice(0, 6),
    festive ? 'No festive listings coming up.' : 'Nothing else coming up yet.');
}

async function main() {
  if (!initPage('home')) return;
  const [allEvents, venues] = await Promise.all([listEvents(), listVenues()]);
  events = allEvents.sort(byDate);
  const draw = () => {
    const upcoming = events.filter((e) => !isPast(e));
    renderHero(upcoming, venues.length);
    renderRails(upcoming);
  };
  draw();
  bindEventCardActions($('#main'), () => events);
  window.addEventListener('app:preferences', (e) => { if (e.detail.season) draw(); });
}

main();
