/**
 * One booking with its status, code and actions (receipt, cancel, view).
 * Bind actions with data-action="receipt" | "cancel-booking" and data-ref.
 */
import { html } from '../core/dom.js';
import { url } from '../core/router.js';
import { money, shortDate } from '../core/format.js';
import { STATUS_LABELS } from '../services/bookings.js';
import { statusPill } from './status-pill.js';
import { bookingCode } from './booking-code.js';

export function bookingCard(b, { compact = false } = {}) {
  const canCancel = ['requested', 'confirmed'].includes(b.status);
  const what = b.kind === 'ticket' ? `${b.quantity} × ticket` : `Table for ${b.partySize}`;
  const when = b.date ? `${shortDate(b.date)}${b.time ? ` · ${b.time}` : ''}` : '';
  const price = b.kind === 'ticket' ? (b.known ? (b.total ? money(b.total) : 'Free') : 'Price on request') : 'Pay at the venue';
  return html`
    <article class="panel booking-card${['cancelled', 'declined', 'no-show'].includes(b.status) ? ' is-faded' : ''}">
      <div class="booking-head">
        <div>
          ${statusPill(b.status, STATUS_LABELS[b.status])}
          <h3 class="booking-title">${b.eventId ? html`<a href="${url('event', { id: b.eventId })}">${b.title}</a>` : b.venueId ? html`<a href="${url('venue', { id: b.venueId })}">${b.title}</a>` : b.title}</h3>
          <p class="small">${what} · ${when}${b.place && b.place !== b.title ? ` · ${b.place}` : ''}<br>${price}${b.methodLabel ? ` · ${b.methodLabel}` : ''}</p>
          ${b.reason ? html`<p class="small">Note from the venue: ${b.reason}</p>` : ''}
        </div>
        ${compact ? '' : html`
          <div class="booking-actions">
            ${b.paid ? html`<button type="button" class="btn btn-outline btn-sm" data-action="receipt" data-ref="${b.reference}">Receipt</button>` : ''}
            ${canCancel ? html`<button type="button" class="btn btn-outline btn-sm" data-action="cancel-booking" data-ref="${b.reference}">Cancel</button>` : ''}
          </div>`}
      </div>
      ${['confirmed', 'checked-in'].includes(b.status)
        ? bookingCode(b.reference)
        : b.status === 'requested' ? html`<p class="small">Your booking code appears here once the venue confirms.</p>` : ''}
    </article>`;
}
