/** Badge showing where a listing came from. */
import { html } from '../core/dom.js';

export function sourceBadge(event) {
  return event.source.type === 'facebook'
    ? html`<span class="badge badge-fb">Facebook Events</span>`
    : html`<span class="badge badge-ig">Instagram ${event.source.handle}</span>`;
}
