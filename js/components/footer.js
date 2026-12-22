/**
 * Site footer.
 */
import { APP } from '../config.js';
import { url } from '../core/router.js';
import { html, render } from '../core/dom.js';
import { shortDate } from '../core/format.js';

export function renderFooter() {
  const root = document.getElementById('site-footer');
  if (!root) return;
  render(root, html`
    <div class="imigongo" aria-hidden="true"></div>
    <div class="footer-inner">
      <p class="small">
        © ${new Date().getFullYear()} ${APP.company} · ${APP.city}.<br>
        Listings checked ${shortDate(APP.listingsCheckedOn)} 2026 against their Facebook and Instagram sources — confirm times and prices there before going.
      </p>
      <nav aria-label="Footer">
        <a href="${url('events')}">Events</a>
        <a href="${url('venues')}">Venues</a>
        <a href="${url('ride')}">Ride Me Home</a>
        <a href="${url('concept')}">Concept note</a>
      </nav>
    </div>`);
}
