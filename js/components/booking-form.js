/**
 * Booking panels:
 *   eventBookingPanel(event, user)   tickets or a table for an event
 *   tableRequestPanel(venue, user)   a table at a venue on a chosen date
 * Call bindBookingForm(root, { event, venue, user, onDone }) once after render.
 */
import { html, render, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { money, todayISO } from '../core/format.js';
import { hasCapability } from '../core/access.js';
import { isPast } from '../services/events.js';
import { getConfig } from '../services/platform.js';
import { listMethods, defaultMethod, methodLabel } from '../services/wallet.js';
import { createBooking, priceSummary, TABLE_SIZES, TABLE_TIMES } from '../services/bookings.js';
import { field, validateForm, rules } from './form-field.js';
import { bookingCode } from './booking-code.js';
import { toast } from './toast.js';

function gate(user, title) {
  if (!user) {
    return html`<div class="panel"><h2>${title}</h2><p class="small">Sign in to book tickets and tables, keep your booking codes and get notified when the venue confirms.</p>
      <a class="btn btn-amber" href="${url('login', { next: window.location.pathname + window.location.search })}">🔑 Sign in to book (demo)</a></div>`;
  }
  if (!hasCapability(user, 'bookings.create')) {
    return html`<div class="panel"><h2>${title}</h2><p class="small">Bookings are made from a General user account. Use <b>Switch role (demo)</b> at the top to try it.</p></div>`;
  }
  return null;
}

function methodField(user) {
  const methods = listMethods(user.id);
  if (!methods.length) {
    return html`<p class="notice">No payment method yet. <a href="${url('user/wallet')}">Add MoMo or Airtel Money in your Wallet</a>.</p>`;
  }
  const def = defaultMethod(user.id);
  return field({ name: 'methodId', label: 'Pay with', type: 'select', value: def ? def.id : '', options: methods.map((m) => ({ value: m.id, label: `${methodLabel(m)}${m.label ? ` — ${m.label}` : ''}` })) });
}

function summaryHTML(event, kind, qty) {
  if (kind === 'table') return html`<p class="small">Tables are requests: the venue confirms, and you pay at the venue.</p>`;
  const p = priceSummary(event, qty);
  if (!p.known) return html`<p class="small">The organiser hasn't published a price here — your request reserves a spot and they confirm the price.</p>`;
  if (!p.total) return html`<p class="summary-total">Free entry</p>`;
  return html`
    <dl class="summary-lines">
      <div><dt>${qty} × ${money(p.unit)}</dt><dd>${money(p.subtotal)}</dd></div>
      <div><dt>Service fee (${getConfig().commissions.ticketingFee}%)</dt><dd>${money(p.fee)}</dd></div>
      <div class="summary-total"><dt>Total</dt><dd>${money(p.total)}</dd></div>
    </dl>`;
}

function submitLabel(event, kind, qty) {
  if (kind === 'table') return 'Request table →';
  const p = priceSummary(event, qty);
  if (!p.known) return 'Request tickets →';
  if (!p.total) return 'Get free tickets →';
  return `Pay ${money(p.total)} (demo) →`;
}

export function eventBookingPanel(event, user) {
  const blocked = gate(user, 'Book a ticket or table');
  if (blocked) return blocked;
  if (isPast(event)) return html`<div class="panel"><h2>Booking</h2><p class="small">This event has ended, so booking is closed.</p><a class="btn btn-outline btn-sm" href="${url('events')}">Find upcoming events</a></div>`;
  const ticketing = getConfig().flags.ticketing;
  const kind = ticketing ? 'ticket' : 'table';
  return html`
    <div class="panel">
      <h2>Book a ticket or table</h2>
      <form class="form" id="booking-form" novalidate>
        ${field({ name: 'kind', label: 'What are you booking?', type: 'radio', value: kind, options: [...(ticketing ? [{ value: 'ticket', label: '🎟️ Tickets' }] : []), { value: 'table', label: '🍽️ Table' }], hint: ticketing ? '' : 'Ticket sales are paused right now.' })}
        <div data-kind="ticket"${kind === 'ticket' ? '' : html` hidden`}>
          ${field({ name: 'quantity', label: 'Number of tickets', type: 'number', value: 2, min: 1, max: 10, inputmode: 'numeric' })}
          ${methodField(user)}
        </div>
        <div data-kind="table"${kind === 'table' ? '' : html` hidden`}>
          ${field({ name: 'partySize', label: 'Table size', type: 'select', value: 4, options: TABLE_SIZES.map((n) => ({ value: n, label: `${n} people` })) })}
          ${field({ name: 'note', label: 'Note for the venue (optional)', type: 'textarea', rows: 2, placeholder: 'e.g. birthday, near the stage' })}
        </div>
        <div class="summary" id="booking-summary" aria-live="polite">${summaryHTML(event, kind, 2)}</div>
        <button class="btn btn-amber" type="submit" id="booking-submit">${submitLabel(event, kind, 2)}</button>
        <div id="booking-result" aria-live="polite"></div>
      </form>
    </div>`;
}

export function tableRequestPanel(venue, user) {
  const blocked = gate(user, 'Request a table');
  if (blocked) return blocked;
  return html`
    <div class="panel">
      <h2>Request a table</h2>
      <form class="form" id="booking-form" novalidate>
        <input type="hidden" name="kind" value="table">
        ${field({ name: 'date', label: 'Date', type: 'date', value: todayISO(), min: todayISO(), required: true })}
        ${field({ name: 'time', label: 'Time', type: 'select', value: '20:00', options: TABLE_TIMES.map((t) => ({ value: t, label: t })) })}
        ${field({ name: 'partySize', label: 'Table size', type: 'select', value: 4, options: TABLE_SIZES.map((n) => ({ value: n, label: `${n} people` })) })}
        ${field({ name: 'note', label: 'Note for the venue (optional)', type: 'textarea', rows: 2 })}
        <p class="small">${venue.name} confirms your table; you pay at the venue.</p>
        <button class="btn btn-amber" type="submit">Request table →</button>
        <div id="booking-result" aria-live="polite"></div>
      </form>
    </div>`;
}

export function bindBookingForm(root, { event = null, venue = null, user, onDone }) {
  const form = $('#booking-form', root);
  if (!form) return;
  const kindOf = () => form.elements.kind.value || 'table';
  const refresh = () => {
    if (!event) return;
    const kind = kindOf();
    form.querySelectorAll('[data-kind]').forEach((el) => { el.hidden = el.dataset.kind !== kind; });
    const qty = Math.min(10, Math.max(1, Number(form.elements.quantity.value) || 1));
    render($('#booking-summary', form), summaryHTML(event, kind, qty));
    $('#booking-submit', form).textContent = submitLabel(event, kind, qty);
  };
  form.addEventListener('input', refresh);
  form.addEventListener('change', refresh);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const kind = kindOf();
    const ruleMap = kind === 'ticket'
      ? { quantity: [rules.required(), rules.min(1, 'At least 1 ticket.'), (v) => (Number(v) > 10 ? 'At most 10 tickets.' : '')] }
      : (venue ? { date: [rules.required(), (v) => (v < todayISO() ? 'Choose today or a later date.' : '')] } : {});
    const data = validateForm(form, ruleMap);
    if (!data) return;
    const out = $('#booking-result', form);
    try {
      const booking = await createBooking(user, { ...data, kind, eventId: event ? event.id : null, venueId: venue ? venue.id : null });
      render(out, html`
        <div class="success">
          <b>${booking.status === 'confirmed' ? '✓ Booking confirmed' : '✓ Request sent'}</b>
          <p class="small">${booking.status === 'confirmed'
            ? (booking.paid ? `Paid ${money(booking.total)} with ${booking.methodLabel} (demo — no money moved).` : 'Show this code at the door.')
            : 'The venue will confirm — we\'ll notify you.'}</p>
          ${booking.status === 'confirmed' ? bookingCode(booking.reference) : ''}
          <a class="btn btn-outline btn-sm" href="${url('user/bookings')}">View my bookings →</a>
        </div>`);
      toast(booking.status === 'confirmed' ? 'Booking confirmed' : 'Request sent');
      if (onDone) onDone(booking);
    } catch (err) {
      render(out, html`<p class="form-error" role="alert">${err.message}</p>`);
    }
  });
  refresh();
}
