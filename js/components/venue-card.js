/** Venue card used on the Venues page. */
import { html } from '../core/dom.js';
import { url } from '../core/router.js';
import { plural } from '../core/format.js';
import { venueBadge } from './source-badge.js';

export function venueCard(venue, upcomingCount = 0) {
  const href = url('venue', { id: venue.id });
  return html`
    <article class="card">
      <div class="card-top">
        ${venueBadge(venue)} <span class="badge badge-cat">${venue.category}</span>
        ${upcomingCount ? html` <span class="badge badge-muted">${plural(upcomingCount, 'upcoming event')}</span>` : ''}
        <h3><a href="${href}">${venue.name}</a></h3>
        <div class="meta">📍 ${venue.area}<br>${venue.handles}</div>
        <p class="small">${venue.about}</p>
      </div>
      <div class="card-actions">
        <a class="btn btn-amber btn-sm" href="${href}">View venue</a>
        <a class="btn btn-outline btn-sm" href="${url('map', { venue: venue.id })}">Map</a>
      </div>
    </article>`;
}
