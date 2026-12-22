/** Badge showing where a listing came from. Organizer events are demo listings in this build. */
import { html } from '../core/dom.js';

export function sourceBadge(event) {
  if (event.source.type === 'organizer') return html`<span class="badge badge-demo">Demo listing · ${event.source.handle}</span>`;
  return event.source.type === 'facebook'
    ? html`<span class="badge badge-fb">Facebook Events</span>`
    : html`<span class="badge badge-ig">Instagram ${event.source.handle}</span>`;
}

/** Badge for venues: made-up demo venues say so. */
export function venueBadge(venue) {
  return venue.demo || venue.ownerId ? html`<span class="badge badge-demo">Demo listing</span>` : '';
}
