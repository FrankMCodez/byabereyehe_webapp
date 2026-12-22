/**
 * Event detail (?id=): details, booking, saving, group vote, venue and ride links.
 */
import { initPage } from '../app.js';
import { APP } from '../config.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url, param } from '../core/router.js';
import { shareLink } from '../core/share.js';
import { getEvent, dateLabel, isPast } from '../services/events.js';
import { isSaved, toggleSaved } from '../services/saved.js';
import { votesFor, vote, getPlan } from '../services/plan.js';
import { createBooking, BOOKING_TYPES, PAYMENT_METHODS } from '../services/bookings.js';
import { sourceBadge } from '../components/source-badge.js';
import { bookingCode } from '../components/booking-code.js';
import { emptyState } from '../components/empty-state.js';
import { toast } from '../components/toast.js';

let event;

function bookingPanel() {
  if (isPast(event)) {
    return html`<div class="panel"><h2>Booking</h2><p class="small">This event has ended, so booking is closed.</p><a class="btn btn-outline btn-sm" href="${url('events')}">Find upcoming events</a></div>`;
  }
  return html`
    <div class="panel">
      <h2>Book a ticket or table</h2>
      ${event.price === null ? html`<p class="small">The organiser hasn't published a price here yet — your request reserves a spot and the venue confirms the price.</p>` : ''}
      <form class="form" id="booking-form" novalidate>
        <label>What are you booking?
          <select name="type">${BOOKING_TYPES.map((t) => html`<option>${t}</option>`)}</select>
        </label>
        <label>Pay with
          <select name="payment">${PAYMENT_METHODS.map((p) => html`<option>${p}</option>`)}</select>
        </label>
        <label>Mobile money number
          <input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="078 123 4567" required>
        </label>
        <p class="small">You'll get a payment prompt on this number. Never share your PIN with anyone.</p>
        <button class="btn btn-amber" type="submit">Request booking →</button>
        <div id="booking-result" aria-live="polite"></div>
      </form>
    </div>`;
}

function planPanel() {
  const saved = isSaved(event.id);
  const plan = getPlan();
  const mine = plan.myVote === event.id;
  return html`
    <div class="panel">
      <h2>Plan with friends</h2>
      <p class="small">${plan.name}: ${plan.members.join(', ')}.</p>
      <div class="stack">
        <button type="button" class="btn ${saved ? 'btn-amber' : 'btn-outline'}" data-action="save" aria-pressed="${saved ? 'true' : 'false'}">${saved ? 'Saved ✓' : 'Save for later ♥'}</button>
        <button type="button" class="btn ${mine ? 'btn-amber' : 'btn-dark'}" data-action="vote">${mine ? 'Your vote ✓' : 'Vote for this'} · ${votesFor(event.id)} votes</button>
        <button type="button" class="btn btn-outline" data-action="share">🔗 Share with friends</button>
        <a class="btn btn-outline" href="${url('saved')}">Open Saved &amp; Plan →</a>
      </div>
    </div>`;
}

function venueLine() {
  return event.venue
    ? html`<a href="${url('venue', { id: event.venue.id })}">${event.venueName}</a>`
    : event.venueName;
}

function template() {
  return html`
    <p class="crumb"><a href="${url('events')}">Events</a> › <a href="${url('events', { cat: event.category })}">${event.category}</a> › <b>${event.title}</b></p>
    <article class="detail">
      <div>${sourceBadge(event)} <span class="badge badge-cat">${event.category}</span>${isPast(event) ? html` <span class="badge badge-muted">Ended</span>` : ''}</div>
      <h1>${event.title}</h1>
      <p class="meta" style="font-size:15px">📍 ${venueLine()} · ${event.area}<br>🗓️ ${dateLabel(event)}<br>💰 ${event.priceLabel}</p>
      <p style="line-height:1.6">${event.description}</p>
      <p class="small">Source: <a href="${event.source.url}" target="_blank" rel="noopener">View the original listing ↗</a> — confirm time and price there before going.</p>
      <div class="row">
        ${event.venue ? html`<a class="btn btn-outline btn-sm" href="${url('map', { venue: event.venue.id })}">🗺️ Show on map</a>` : ''}
        ${event.venue ? html`<a class="btn btn-outline btn-sm" href="${url('venue', { id: event.venue.id })}">📍 Venue profile</a>` : ''}
      </div>
      <div class="promo-strip">
        <span>🌙 <b>Enjoy the night. We'll get you home.</b> <i>Subira mu rugo neza</i> — add a verified driver for the trip back.</span>
        <a class="btn btn-dark btn-sm" href="${url('ride', { from: event.venueName })}">Add Ride Me Home →</a>
      </div>
    </article>
    <div class="two-col mt-2">
      <div id="booking-slot">${bookingPanel()}</div>
      <div id="plan-slot">${planPanel()}</div>
    </div>`;
}

async function onBook(formEl) {
  const out = $('#booking-result');
  try {
    const booking = await createBooking({
      eventId: event.id,
      type: formEl.type.value,
      payment: formEl.payment.value,
      phone: formEl.phone.value,
    });
    render(out, html`
      <div class="success">
        <b>✓ Booking requested</b>
        <p class="small">${booking.type} · ${booking.payment} prompt to 0${booking.phone}${APP.env === 'development' ? ' (development: no payment is taken)' : ''}.</p>
        ${bookingCode(booking.reference)}
        <a class="btn btn-outline btn-sm mt-1" href="${url('bookings')}">View my bookings →</a>
      </div>`);
    formEl.phone.value = '';
    toast('Booking requested');
  } catch (error) {
    render(out, html`<p class="small" role="alert" style="color:var(--red);font-weight:800">${error.message}</p>`);
  }
}

async function main() {
  if (!initPage('event')) return;
  const root = $('#event-root');
  event = await getEvent(param('id'));
  if (!event) {
    render(root, emptyState({
      title: "We couldn't find that event",
      text: 'It may have been removed, or the link is incomplete.',
      action: html`<a class="btn btn-amber" href="${url('events')}">Browse events</a>`,
    }));
    return;
  }
  document.title = `${event.title} · ${APP.name}`;
  render(root, template());

  root.addEventListener('submit', (e) => {
    if (e.target.id === 'booking-form') { e.preventDefault(); onBook(e.target); }
  });
  onAction(root, {
    save() {
      const now = toggleSaved(event.id);
      render($('#plan-slot'), planPanel());
      toast(now ? 'Saved — find it in Saved & Plan ❤️' : 'Removed from Saved');
    },
    vote() {
      toast(vote(event.id) ? 'Vote counted' : 'You already voted for this one');
      render($('#plan-slot'), planPanel());
    },
    share() {
      shareLink({ title: event.title, text: `${event.title} — ${dateLabel(event)}`, url: url('event', { id: event.id }) });
    },
  });
}

main();
