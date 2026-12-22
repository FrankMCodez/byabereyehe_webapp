/**
 * My bookings: upcoming and history, booking codes, receipts, cancel.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $, $$ } from '../core/dom.js';
import { url, param, setParams } from '../core/router.js';
import { listBookings, cancelBooking, getBooking, isUpcomingBooking } from '../services/bookings.js';
import { bookingCard } from '../components/booking-card.js';
import { showBookingReceipt } from '../components/receipt.js';
import { emptyState } from '../components/empty-state.js';
import { loadingBlock, errorBlock } from '../components/data-table.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

let user;
let view = param('view') === 'history' ? 'history' : 'upcoming';

async function draw() {
  const list = $('#booking-list');
  render(list, loadingBlock('Loading bookings…'));
  $$('[data-action="view"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.value === view ? 'true' : 'false'));
  try {
    const all = await listBookings({ userId: user.id });
    const upcoming = all.filter((b) => isUpcomingBooking(b)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const history = all.filter((b) => !isUpcomingBooking(b));
    $('#count-upcoming').textContent = upcoming.length;
    $('#count-history').textContent = history.length;
    const shown = view === 'history' ? history : upcoming;
    render(list, shown.length
      ? shown.map((b) => bookingCard(b))
      : emptyState(view === 'history'
        ? { title: 'No past bookings yet', text: 'Bookings you\'ve used or cancelled appear here, with receipts.' }
        : { title: 'No upcoming bookings', text: 'Book a ticket or a table from any event or venue.', action: html`<a class="btn btn-amber" href="${url('events')}">Find events</a>` }));
  } catch {
    render(list, errorBlock("Couldn't load your bookings."));
  }
}

const ctx = initShell('user/bookings');
if (ctx) {
  user = ctx.user;
  draw();
  onAction($('#main'), {
    view(el) { view = el.dataset.value; setParams({ view: view === 'history' ? 'history' : '' }); draw(); },
    async receipt(el) { const b = await getBooking(el.dataset.ref); if (b) showBookingReceipt(b); },
    async 'cancel-booking'(el) {
      const b = await getBooking(el.dataset.ref);
      const ok = await confirmAction({
        title: 'Cancel this booking?',
        message: `${b.title} · ${b.reference}.${b.paid ? ' Your payment will be refunded to your mobile money (demo).' : ''}`,
        confirmLabel: 'Cancel booking',
        danger: true,
      });
      if (!ok) return;
      try { await cancelBooking(user, el.dataset.ref); toast('Booking cancelled'); } catch (e) { toast(e.message); }
      draw();
    },
    retry: draw,
  });
}
