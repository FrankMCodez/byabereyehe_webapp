/**
 * Organizer: tickets and attendees for one event (?event=): sold / remaining
 * per ticket type, door check-in (demo scanner + manual code entry), the
 * attendee list and a CSV export.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url, param, setParams } from '../core/router.js';
import { money } from '../core/format.js';
import { listOrganizerEvents, dateLabel, displayStatus, byDate } from '../services/events.js';
import { eventStats } from '../services/organizer.js';
import { ticketsSold, packagesSold, respondToBooking, findForCheckIn, STATUS_LABELS } from '../services/bookings.js';
import { field, validateForm, rules } from '../components/form-field.js';
import { dataTable, loadingBlock, errorBlock } from '../components/data-table.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { toast } from '../components/toast.js';

let user;
let events = [];
let event = null;
let stats = null;
let lastResult = null;

function eventPicker() {
  return html`
    <form class="form" id="event-picker">
      ${field({ name: 'event', label: 'Event', type: 'select', value: event ? event.id : '', options: events.map((e) => ({ value: e.id, label: `${e.title} · ${dateLabel(e)}${displayStatus(e) === 'past' ? ' (past)' : ''}` })) })}
    </form>`;
}

function typeBreakdown() {
  const sold = ticketsSold(event.id);
  const pkgSold = packagesSold(event.id);
  const rows = [
    ...(event.ticketTypes || []).map((t) => ({ name: t.name, price: t.price, total: t.qty, sold: (sold[t.id] || 0) + (event.demoSales && event.ticketTypes[0] === t ? event.demoSales.tickets : 0) })),
    ...(event.tablePackages || []).map((p) => ({ name: `🍽️ ${p.name}`, price: p.price, total: p.qty, sold: pkgSold[p.id] || 0 })),
  ];
  return html`<ul class="link-list">${rows.map((r) => html`
    <li><span><b>${r.name}</b><span class="small">${r.price ? money(r.price) : 'Free'} · ${r.sold} sold · ${Math.max(0, r.total - r.sold)} left</span>
      <progress class="eta-progress" max="${r.total}" value="${Math.min(r.sold, r.total)}" aria-label="${r.sold} of ${r.total} sold"></progress></span></li>`)}</ul>`;
}

function resultHTML() {
  if (!lastResult) return '';
  const { ok, message, booking } = lastResult;
  return ok
    ? html`<div class="success" role="status"><b>✓ ${message}</b><p class="small">${booking.userName} · ${booking.kind === 'ticket' ? `${booking.quantity} × ${booking.ticketTypeName || 'ticket'}` : booking.packageName} · ${booking.reference}</p></div>`
    : html`<p class="form-error" role="alert">✕ ${message}</p>`;
}

function attendeeTable() {
  const rows = stats.bookings.filter((b) => b.status !== 'requested');
  return dataTable({
    caption: 'Attendees',
    columns: [
      { label: 'Guest', render: (b) => html`<b>${b.userName}</b>` },
      { label: 'Code', render: (b) => html`<span class="booking-ref">${b.reference}</span>` },
      { label: 'Ticket', render: (b) => (b.kind === 'ticket' ? `${b.quantity} × ${b.ticketTypeName || 'ticket'}` : b.packageName || `Table for ${b.partySize}`) },
      { label: 'Status', render: (b) => statusPill(b.status, STATUS_LABELS[b.status]) },
      { label: 'Action', align: 'end', render: (b) => (b.status === 'confirmed' ? html`<button type="button" class="btn btn-amber btn-sm" data-action="check-in" data-ref="${b.reference}">Check in</button>` : '—') },
    ],
    rows,
    empty: { title: 'No attendees yet', text: 'Guests appear here as soon as they book.' },
  });
}

function draw() {
  if (!events.length) {
    render($('#page-root'), emptyState({ title: 'No events to check in', text: 'Once an event is live, its tickets and attendees show here.', action: html`<a class="btn btn-amber" href="${url('organizer/event-edit')}">Create event</a>` }));
    return;
  }
  const live = displayStatus(event) === 'live';
  render($('#page-root'), html`
    ${eventPicker()}
    <div class="stat-grid mt-2">
      <div class="stat-card"><span class="stat-label">Tickets sold</span><b class="stat-value">${stats.sold} / ${stats.capacity}</b>${stats.demo ? html`<span class="stat-hint">Includes demo sales</span>` : ''}</div>
      <div class="stat-card"><span class="stat-label">Checked in</span><b class="stat-value">${stats.checkedIn} / ${stats.expected}</b><span class="stat-hint">guests</span></div>
      <div class="stat-card"><span class="stat-label">Net sales</span><b class="stat-value">${money(stats.net)}</b></div>
    </div>
    <div class="dash-cols">
      <section class="panel" aria-labelledby="ci-title">
        <h2 id="ci-title">Door check-in</h2>
        ${live ? html`
          <div class="scanner" aria-hidden="true"><span>📷</span><span class="small">Camera preview</span></div>
          <button type="button" class="btn btn-dark btn-block" data-action="simulate-scan">Simulate a scan (demo)</button>
          <form class="form mt-2" id="code-form" novalidate>
            ${field({ name: 'code', label: 'Or type the booking code', placeholder: 'BYB-261222-AB12', autocomplete: 'off', required: true })}
            <button type="submit" class="btn btn-amber">Check in</button>
          </form>
          <div id="ci-result" aria-live="polite">${resultHTML()}</div>`
          : html`<p class="small">Check-in opens for live events. This one is ${displayStatus(event)}.</p>`}
      </section>
      <section class="panel" aria-labelledby="tt-title">
        <h2 id="tt-title">Tickets</h2>
        ${typeBreakdown()}
      </section>
    </div>
    <section class="panel" aria-labelledby="att-title">
      <div class="panel-head"><h2 id="att-title">Attendees</h2><button type="button" class="btn btn-outline btn-sm" data-action="export">⬇️ Export CSV</button></div>
      ${attendeeTable()}
    </section>`);
}

async function select(id) {
  event = events.find((e) => e.id === Number(id)) || events[0];
  if (!event) { draw(); return; }
  setParams({ event: event.id });
  stats = await eventStats(event);
  draw();
}

async function checkIn(reference) {
  try {
    const booking = await respondToBooking(user, reference, 'check-in');
    lastResult = { ok: true, message: 'Checked in', booking };
    toast(`${booking.userName} checked in`);
  } catch (err) {
    lastResult = { ok: false, message: err.message };
  }
  stats = await eventStats(event);
  draw();
}

function exportCSV() {
  const rows = [['Guest', 'Phone', 'Code', 'Ticket', 'Quantity', 'Status', 'Paid (RWF)']]
    .concat(stats.bookings.map((b) => [b.userName, b.userPhone || '', b.reference, b.ticketTypeName || b.packageName || 'Table', b.quantity || 1, STATUS_LABELS[b.status], b.paid ? b.total : 0]));
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = `attendees-${event.id}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  toast(`Exported ${stats.bookings.length} bookings`);
}

async function main() {
  const ctx = initShell('organizer/attendees');
  if (!ctx) return;
  user = ctx.user;
  render($('#page-root'), loadingBlock('Loading attendees…'));
  try {
    events = (await listOrganizerEvents(user.id)).filter((e) => ['live', 'cancelled'].includes(e.status)).sort(byDate);
    const preferred = param('event') || (events.find((e) => displayStatus(e) === 'live') || {}).id;
    await select(preferred);
  } catch (err) {
    console.error(err);
    render($('#page-root'), errorBlock("Couldn't load attendees."));
  }
  const root = $('#page-root');
  root.addEventListener('change', (e) => { if (e.target.name === 'event') { lastResult = null; select(e.target.value); } });
  root.addEventListener('submit', async (e) => {
    if (e.target.id !== 'code-form') return;
    e.preventDefault();
    const data = validateForm(e.target, { code: [rules.required('Enter the booking code.')] });
    if (!data) return;
    try {
      const booking = await findForCheckIn(data.code, { eventId: event.id });
      await checkIn(booking.reference);
    } catch (err) {
      lastResult = { ok: false, message: err.message };
      draw();
    }
  });
  onAction(root, {
    'check-in'(btn) { checkIn(btn.dataset.ref); },
    'simulate-scan'() {
      const next = stats.bookings.find((b) => b.status === 'confirmed');
      if (!next) { lastResult = { ok: false, message: 'Nobody left to check in for this event.' }; draw(); return; }
      checkIn(next.reference);
    },
    export: exportCSV,
    retry: main,
  });
}

main();
