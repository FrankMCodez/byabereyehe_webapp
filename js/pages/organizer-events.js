/**
 * Organizer: my events, filtered by status, with the actions each state allows
 * (edit, submit, withdraw, cancel with refunds, delete, view live listing).
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url, param, setParams } from '../core/router.js';
import { listOrganizerEvents, dateLabel, byDate } from '../services/events.js';
import { eventStats, submitEvent, withdrawEvent, deleteEvent, cancelEvent } from '../services/organizer.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { loadingBlock, errorBlock } from '../components/data-table.js';
import { reasonModal, confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

const FILTERS = [
  { value: 'all', label: 'All' }, { value: 'draft', label: 'Drafts' }, { value: 'pending', label: 'In review' },
  { value: 'live', label: 'Live' }, { value: 'past', label: 'Past' }, { value: 'rejected', label: 'Rejected' }, { value: 'cancelled', label: 'Cancelled' },
];
const STATUS_LABEL = { draft: 'Draft', pending: 'Waiting for review', live: 'Live', past: 'Past', rejected: 'Rejected', cancelled: 'Cancelled' };
const HOST_LABEL = { requested: ['pending', 'Venue asked'], accepted: ['approved', 'Venue confirmed'], declined: ['declined', 'Venue declined'] };

let user;
let rows = [];
let filter = param('status') || 'all';

function actions(e, s) {
  const edit = html`<a class="btn btn-outline btn-sm" href="${url('organizer/event-edit', { id: e.id })}">${['draft', 'rejected'].includes(e.status) ? 'Edit' : 'View / edit'}</a>`;
  switch (s.status) {
    case 'draft':
    case 'rejected':
      return html`${edit}<button type="button" class="btn btn-amber btn-sm" data-action="submit" data-id="${e.id}">Submit for review</button><button type="button" class="btn btn-outline btn-sm" data-action="delete" data-id="${e.id}" data-title="${e.title}">Delete</button>`;
    case 'pending':
      return html`<a class="btn btn-outline btn-sm" href="${url('organizer/event-edit', { id: e.id })}">View</a><button type="button" class="btn btn-outline btn-sm" data-action="withdraw" data-id="${e.id}">Withdraw to edit</button>`;
    case 'live':
      return html`${edit}<a class="btn btn-amber btn-sm" href="${url('organizer/attendees', { event: e.id })}">Attendees</a><a class="btn btn-outline btn-sm" href="${url('event', { id: e.id })}">Public page</a><button type="button" class="btn btn-outline btn-sm" data-action="cancel" data-id="${e.id}" data-title="${e.title}">Cancel event</button>`;
    case 'past':
      return html`<a class="btn btn-outline btn-sm" href="${url('organizer/attendees', { event: e.id })}">Attendees</a><a class="btn btn-outline btn-sm" href="${url('organizer/earnings')}">Sales</a>`;
    default:
      return edit;
  }
}

function draw() {
  const counts = Object.fromEntries(FILTERS.map((f) => [f.value, f.value === 'all' ? rows.length : rows.filter((r) => r.s.status === f.value).length]));
  const shown = rows.filter((r) => filter === 'all' || r.s.status === filter);
  render($('#page-root'), html`
    <div class="row mb-2"><a class="btn btn-amber" href="${url('organizer/event-edit')}">➕ Create event</a></div>
    <div class="chips mb-2" role="group" aria-label="Show events">
      ${FILTERS.map((f) => html`<button type="button" class="chip" data-action="filter" data-value="${f.value}" aria-pressed="${filter === f.value ? 'true' : 'false'}">${f.label} <span class="nav-count">${counts[f.value]}</span></button>`)}
    </div>
    <div class="stack-lg">
      ${shown.length ? shown.map(({ e, s }) => html`
        <article class="panel booking-card">
          <div class="booking-head">
            <div>
              <h2 class="booking-title">${e.title}</h2>
              <p class="small">🗓️ ${dateLabel(e)} · 📍 ${e.venueName}${e.area ? ` · ${e.area}` : ''}</p>
            </div>
            <div class="row">${statusPill(s.status, STATUS_LABEL[s.status])}${e.hostStatus && HOST_LABEL[e.hostStatus] ? statusPill(...HOST_LABEL[e.hostStatus]) : ''}</div>
          </div>
          ${e.status === 'rejected' ? html`<p class="notice">Not approved: ${e.reason}. Edit it and submit again.</p>` : ''}
          ${e.status === 'cancelled' ? html`<p class="small">Cancelled: ${e.reason}</p>` : ''}
          ${s.capacity ? html`<p class="small">${s.sold} of ${s.capacity} tickets sold${s.tables ? ` · ${s.tables} table packages` : ''}${s.demo ? ' · includes demo sales' : ''}</p>
            <progress class="eta-progress" max="${s.capacity}" value="${Math.min(s.sold, s.capacity)}" aria-label="${s.sold} of ${s.capacity} tickets sold"></progress>` : ''}
          <div class="booking-actions">${actions(e, s)}</div>
        </article>`)
        : emptyState({ title: filter === 'all' ? 'No events yet' : `No ${FILTERS.find((f) => f.value === filter).label.toLowerCase()}`, text: 'Create an event, save it as a draft and submit it when it’s ready.' })}
    </div>`);
}

async function load() {
  render($('#page-root'), loadingBlock('Loading your events…'));
  try {
    const events = (await listOrganizerEvents(user.id)).sort(byDate);
    rows = await Promise.all(events.map(async (e) => ({ e, s: await eventStats(e) })));
    draw();
  } catch (err) {
    console.error(err);
    render($('#page-root'), errorBlock("Couldn't load your events."));
  }
}

const ctx = initShell('organizer/events');
if (ctx) {
  user = ctx.user;
  load();
  onAction($('#page-root'), {
    filter(btn) { filter = btn.dataset.value; setParams({ status: filter === 'all' ? '' : filter }); draw(); },
    async submit(btn) {
      try { await submitEvent(user, btn.dataset.id); toast('Submitted — the team will review it'); load(); } catch (err) { toast(err.message); }
    },
    async withdraw(btn) {
      if (!await confirmAction({ title: 'Withdraw from review?', message: 'It goes back to your drafts. Submit it again when you have made your changes.', confirmLabel: 'Withdraw' })) return;
      await withdrawEvent(user, btn.dataset.id); toast('Moved back to drafts'); load();
    },
    async delete(btn) {
      if (!await confirmAction({ title: `Delete “${btn.dataset.title}”?`, message: 'This draft is removed for good.', confirmLabel: 'Delete draft', danger: true })) return;
      await deleteEvent(user, btn.dataset.id); toast('Draft deleted'); load();
    },
    async cancel(btn) {
      const reason = await reasonModal({
        title: `Cancel “${btn.dataset.title}”?`,
        message: "Every guest is notified and paid tickets are refunded to their mobile money (demo). This can't be undone.",
        label: 'Message to guests', placeholder: 'e.g. The artist is unwell. Sorry!', confirmLabel: 'Cancel event',
      });
      if (!reason) return;
      try {
        const refunded = await cancelEvent(user, btn.dataset.id, reason);
        toast(`Event cancelled · ${refunded} booking${refunded === 1 ? '' : 's'} refunded`);
        load();
      } catch (err) { toast(err.message); }
    },
    retry: load,
  });
}
