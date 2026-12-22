/**
 * Event rails (Tonight / This weekend / season) shared by the home page and
 * the General user dashboard.
 */
import { html } from '../core/dom.js';
import { url } from '../core/router.js';
import { todayISO, shortDate, weekendRange } from '../core/format.js';
import { isPast, isOn, isThisWeekend, isFestive } from '../services/events.js';
import { eventCard } from './event-card.js';

function cards(list, emptyText) {
  return list.length
    ? list.map((e) => eventCard(e))
    : html`<p class="small">${emptyText} <a href="${url('events')}">See all upcoming events →</a></p>`;
}

/** Returns html for three rails. `season` is 'festive' or 'normal'. */
export function eventRails(events, season, { headingLevel = 2 } = {}) {
  const today = todayISO();
  const { start, end } = weekendRange(today);
  const upcoming = events.filter((e) => !isPast(e, today));
  const festive = season === 'festive';
  const h = (text, id) => (headingLevel === 2 ? html`<h2 id="${id}">${text}</h2>` : html`<h3 id="${id}">${text}</h3>`);
  const seasonal = festive ? upcoming.filter(isFestive) : upcoming.filter((e) => !isFestive(e)).slice(0, 6);

  return html`
    <section aria-labelledby="rail-tonight-title">
      <div class="rail-head">${h('Tonight in Kigali', 'rail-tonight-title')}<span>Ibyabereho uyu munsi · Happening today</span></div>
      <div class="rail">${cards(events.filter((e) => isOn(e, today)), 'Nothing listed for tonight yet.')}</div>
    </section>
    <section aria-labelledby="rail-weekend-title">
      <div class="rail-head">${h('This weekend', 'rail-weekend-title')}<span>${shortDate(start)} – ${shortDate(end)} · Parties, throwbacks &amp; live music</span></div>
      <div class="rail">${cards(upcoming.filter((e) => isThisWeekend(e, today)), 'Nothing listed for this weekend yet.')}</div>
    </section>
    <section aria-labelledby="rail-season-title">
      <div class="rail-head">${h(festive ? 'Christmas in Kigali' : 'Coming up', 'rail-season-title')}<span>${festive ? 'Noheli i Kigali · festive dinners, brunches and markets' : 'The next events on the calendar'}</span><a href="${url('events')}">All events →</a></div>
      <div class="rail">${cards(seasonal, festive ? 'No festive listings coming up.' : 'Nothing else coming up yet.')}</div>
    </section>`;
}
