/**
 * Business owner: table bookings at my venues. Requests to accept or decline,
 * today's check-in list, upcoming, and history, with a two-week calendar and
 * check-in by booking code.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { param, setParams } from '../core/router.js';
import { todayISO, addDays, shortDate } from '../core/format.js';
import { listOwnedVenues } from '../services/venues.js';
import { listBookings, respondToBooking, findForCheckIn, STATUS_LABELS } from '../services/bookings.js';
import { field, validateForm, rules } from '../components/form-field.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { loadingBlock, errorBlock } from '../components/data-table.js';
import { reasonModal, confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

const VIEWS = [
  { value: 'requests', label: 'Requests', test: (b, t) => b.status === 'requested' && b.date >= t },
  { value: 'today', label: 'Today', test: (b, t) => b.date === t && ['confirmed', 'checked-in', 'requested'].includes(b.status) },
  { value: 'upcoming', label: 'Upcoming', test: (b, t) => b.date > t && ['confirmed'].includes(b.status) },
  { value: 'history', label: 'History', test: (b, t) => b.date < t || ['declined', 'cancelled', 'no-show', 'checked-in'].includes(b.status) },
];

let user;
let venueIds = [];
let bookings = [];
let view = param('view') || 'requests';
let day = param('day') || '';

function actions(b) {
  if (b.status === 'requested') return html`<button type="button" class="btn btn-amber btn-sm" data-action="accept" data-ref="${b.reference}">Accept</button><button type="button" class="btn btn-outline btn-sm" data-action="decline" data-ref="${b.reference}" data-name="${b.userName}">Decline</button>`;
  if (b.status === 'confirmed') return html`<button type="button" class="btn btn-amber btn-sm" data-action="check-in" data-ref="${b.reference}">Check in</button><button type="button" class="btn btn-outline btn-sm" data-action="no-show" data-ref="${b.reference}" data-name="${b.userName}">No-show</button>`;
  return '';
}

function card(b) {
  const what = b.kind === 'table' ? (b.packageName || `Table for ${b.partySize}`) : `${b.quantity} × ${b.ticketTypeName || 'ticket'}`;
  return html`
    <article class="panel booking-card">
      <div class="booking-head">
        <div><h2 class="booking-title">${b.userName} · ${what}</h2>
          <p class="small">🗓️ ${shortDate(b.date)}${b.time ? ` · ${b.time}` : ''} · 📍 ${b.place}${b.eventId ? ` · ${b.title}` : ''}</p></div>
        ${statusPill(b.status, STATUS_LABELS[b.status])}
      </div>
      ${b.note ? html`<p class="small">“${b.note}”</p>` : ''}
      ${b.reason ? html`<p class="small">Reason: ${b.reason}</p>` : ''}
      <p class="small">Code <span class="booking-ref">${b.reference}</span>${b.userPhone ? ` · 📞 ${b.userPhone}` : ''}</p>
      <div class="booking-actions">${actions(b)}</div>
    </article>`;
}

function calendar(today) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  return html`<div class="cal-strip" role="group" aria-label="Next two weeks">
    ${days.map((d) => {
      const n = bookings.filter((b) => b.date === d && ['requested', 'confirmed', 'checked-in'].includes(b.status)).length;
      const [wd, dd] = shortDate(d).split(' ');
      return html`<button type="button" class="cal-day" data-action="day" data-day="${d}" aria-pressed="${day === d ? 'true' : 'false'}" aria-label="${shortDate(d)}: ${n} bookings">
        <span>${wd}</span><b>${dd}</b><span class="nav-count">${n || ''}</span></button>`;
    })}
  </div>`;
}

function draw() {
  const today = todayISO();
  const v = VIEWS.find((x) => x.value === view) || VIEWS[0];
  const shown = (day ? bookings.filter((b) => b.date === day) : bookings.filter((b) => v.test(b, today)))
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')) * (v.value === 'history' && !day ? -1 : 1));
  render($('#page-root'), html`
    <div class="dash-cols">
      <section class="panel" aria-labelledby="cal-title">
        <h2 id="cal-title">Calendar</h2>
        ${calendar(today)}
        ${day ? html`<p class="small">Showing ${shortDate(day)}. <button type="button" class="link-btn" data-action="day" data-day="">Show all</button></p>` : ''}
      </section>
      <section class="panel" aria-labelledby="door-title">
        <h2 id="door-title">Check in by code</h2>
        <form class="form" id="code-form" novalidate>
          ${field({ name: 'code', label: 'Booking code', placeholder: 'BYB-261222-AB12', autocomplete: 'off', required: true })}
          <button class="btn btn-amber" type="submit">Check in</button>
        </form>
        <div id="door-result" aria-live="polite"></div>
      </section>
    </div>
    <div class="chips mb-2" role="group" aria-label="Show bookings">
      ${VIEWS.map((x) => html`<button type="button" class="chip" data-action="view" data-value="${x.value}" aria-pressed="${!day && view === x.value ? 'true' : 'false'}">${x.label} <span class="nav-count">${bookings.filter((b) => x.test(b, today)).length}</span></button>`)}
    </div>
    <div class="stack-lg">${shown.length ? shown.map(card) : emptyState({ title: day ? 'No bookings that day' : `No ${v.label.toLowerCase()}`, text: v.value === 'requests' ? 'New table requests from guests show here.' : '' })}</div>`);
}

async function load() {
  bookings = (await listBookings({ venueIds })).filter((b) => b.kind === 'table');
  draw();
}

async function act(action, ref, reason = '') {
  try {
    const b = await respondToBooking(user, ref, action, { reason });
    toast({ accept: `Accepted — ${b.userName} has their code`, decline: 'Declined — the guest was told', 'check-in': `${b.userName} checked in`, 'no-show': 'Marked as no-show' }[action]);
    await load();
    return b;
  } catch (err) {
    toast(err.message);
    return null;
  }
}

async function main() {
  const ctx = initShell('business/bookings');
  if (!ctx) return;
  user = ctx.user;
  render($('#page-root'), loadingBlock('Loading bookings…'));
  try {
    venueIds = (await listOwnedVenues(user.id)).map((v) => v.id);
    await load();
  } catch (err) {
    console.error(err);
    render($('#page-root'), errorBlock("Couldn't load bookings."));
  }
  const root = $('#page-root');
  root.addEventListener('submit', async (e) => {
    if (e.target.id !== 'code-form') return;
    e.preventDefault();
    const data = validateForm(e.target, { code: [rules.required('Enter the booking code.')] });
    if (!data) return;
    try {
      const found = await findForCheckIn(data.code, { venueIds });
      const b = await respondToBooking(user, found.reference, 'check-in');
      await load();
      render($('#door-result'), html`<div class="success" role="status"><b>✓ ${b.userName} checked in</b><p class="small">${b.packageName || `Table for ${b.partySize}`} · ${b.reference}</p></div>`);
      toast(`${b.userName} checked in`);
    } catch (err) {
      render($('#door-result'), html`<p class="form-error" role="alert">✕ ${err.message}</p>`);
    }
  });
  onAction(root, {
    view(btn) { view = btn.dataset.value; day = ''; setParams({ view, day: '' }); draw(); },
    day(btn) { day = btn.dataset.day; setParams({ day }); draw(); },
    accept(btn) { act('accept', btn.dataset.ref); },
    async decline(btn) {
      const reason = await reasonModal({ title: `Decline ${btn.dataset.name}'s request?`, message: 'They get a notification with your reason.', label: 'Reason for the guest', placeholder: 'e.g. Fully booked that night — try Sunday?', confirmLabel: 'Decline' });
      if (reason) act('decline', btn.dataset.ref, reason);
    },
    'check-in'(btn) { act('check-in', btn.dataset.ref); },
    async 'no-show'(btn) {
      if (await confirmAction({ title: `Mark ${btn.dataset.name} as a no-show?`, message: 'The table is released and the guest is told.', confirmLabel: 'Mark no-show', danger: true })) act('no-show', btn.dataset.ref, 'Marked as a no-show by the venue.');
    },
    retry: main,
  });
}

main();
