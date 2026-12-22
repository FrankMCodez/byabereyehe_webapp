/**
 * My bookings: booking references, status and cancellation.
 */
import { initPage } from '../app.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { listEvents, dateLabel } from '../services/events.js';
import { listBookings, cancelBooking, STATUS_LABELS } from '../services/bookings.js';
import { bookingCode } from '../components/booking-code.js';
import { emptyState } from '../components/empty-state.js';
import { toast } from '../components/toast.js';

let events = [];

async function draw() {
  const bookings = await listBookings();
  render($('#booking-list'), bookings.length
    ? bookings.map((b) => {
      const e = events.find((x) => x.id === b.eventId);
      const cancelled = b.status === 'cancelled';
      return html`
        <article class="panel${cancelled ? ' is-past' : ''}" style="${cancelled ? 'opacity:.65' : ''}">
          <div class="row" style="justify-content:space-between;align-items:flex-start">
            <div>
              <span class="badge ${cancelled ? 'badge-muted' : 'badge-cat'}">${STATUS_LABELS[b.status] || b.status}</span>
              <h2 class="mt-1">${e ? html`<a href="${url('event', { id: e.id })}">${e.title}</a>` : 'Event no longer listed'}</h2>
              <p class="small">${e ? html`${dateLabel(e)} · ${e.venueName}<br>` : ''}${b.type} · ${b.payment} · 0${b.phone}<br>
              Requested ${new Date(b.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
            </div>
            ${cancelled ? '' : html`<button type="button" class="btn btn-outline btn-sm" data-action="cancel" data-ref="${b.reference}">Cancel booking</button>`}
          </div>
          ${bookingCode(b.reference)}
        </article>`;
    })
    : emptyState({
      title: 'No bookings yet',
      text: 'Book a ticket or a table from any event page and it will appear here.',
      action: html`<a class="btn btn-amber" href="${url('events')}">Browse events</a>`,
    }));
}

async function main() {
  if (!initPage('bookings')) return;
  events = await listEvents();
  await draw();
  onAction($('#booking-list'), {
    async cancel(el) {
      if (!window.confirm('Cancel this booking?')) return;
      await cancelBooking(el.dataset.ref);
      toast('Booking cancelled');
      draw();
    },
  });
}

main();
