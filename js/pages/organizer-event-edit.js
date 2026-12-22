/**
 * Organizer: create or edit an event (?id= to edit). Full form with venue
 * picker, cover placeholder, ticket types and table packages. "Save draft"
 * keeps it private; "Submit for review" sends it to the System Admin queue.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $, $$ } from '../core/dom.js';
import { url, param, setParams } from '../core/router.js';
import { todayISO } from '../core/format.js';
import { CATEGORIES } from '../data/categories.js';
import { AREAS } from '../data/map-layers.js';
import { listVenues } from '../services/venues.js';
import { displayStatus } from '../services/events.js';
import { saveEvent, submitEvent, withdrawEvent, eventProblems, getOwnEvent } from '../services/organizer.js';
import { ticketsSold, packagesSold } from '../services/bookings.js';
import { getConfig } from '../services/platform.js';
import { field, validateForm, rules, clearErrors } from '../components/form-field.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

let user;
let event = null;
let venues = [];
let tickets = [];
let packages = [];

const ROW_FIELDS = {
  tt: [['name', 'Ticket name', 'text'], ['price', 'Price (RWF)', 'number'], ['qty', 'Quantity', 'number']],
  tp: [['name', 'Package name', 'text'], ['price', 'Price (RWF)', 'number'], ['guests', 'Guests', 'number'], ['qty', 'How many', 'number']],
};

function rowsHTML(kind, rows) {
  const sold = event ? (kind === 'tt' ? ticketsSold(event.id) : packagesSold(event.id)) : {};
  if (!rows.length) return html`<p class="small">${kind === 'tt' ? 'No ticket types yet.' : 'No table packages. Add one to sell tables with this event.'}</p>`;
  return rows.map((r, i) => html`
    <div class="repeat-row repeat-${kind}" data-row="${kind}" data-id="${r.id || ''}">
      ${ROW_FIELDS[kind].map(([key, label, type]) => field({ name: `${kind}_${key}_${i}`, label, type, value: r[key] ?? '', min: type === 'number' ? 0 : undefined, inputmode: type === 'number' ? 'numeric' : '' }))}
      <button type="button" class="btn btn-outline btn-sm" data-action="remove-row" data-kind="${kind}" data-index="${i}" aria-label="Remove ${r.name || 'row'}">✕</button>
      ${sold[r.id] ? html`<span class="small repeat-note">${sold[r.id]} sold</span>` : ''}
    </div>`);
}

function readRows(kind) {
  return $$(`[data-row="${kind}"]`).map((row, i) => {
    const out = { id: row.dataset.id || '' };
    ROW_FIELDS[kind].forEach(([key]) => { out[key] = row.querySelector(`[name="${kind}_${key}_${i}"]`).value.trim(); });
    return out;
  });
}

function drawRows() {
  render($('#tt-rows'), rowsHTML('tt', tickets));
  render($('#tp-rows'), rowsHTML('tp', packages));
}

function venueOptions() {
  return [
    { value: '', label: 'Choose a venue…' },
    ...venues.map((v) => ({ value: v.id, label: `${v.name}${v.demo ? ' (demo)' : ''} · ${v.area}` })),
    { value: 'custom', label: 'Somewhere else (type it in)' },
  ];
}

function formHTML(readOnly) {
  const e = event || { date: '', startTime: '20:00', endTime: '', category: 'Nightlife', venueId: '', description: '', area: 'Kimihurura' };
  const venueValue = e.venueId || (event && e.venueName ? 'custom' : '');
  return html`
    <form class="form" id="event-form" novalidate>
      <fieldset class="panel stack-lg"${readOnly ? html` disabled` : ''}>
        <legend class="sub-title">The basics</legend>
        ${field({ name: 'title', label: 'Event title', value: e.title || '', required: true, placeholder: 'e.g. Rooftop Acoustic Night' })}
        ${field({ name: 'category', label: 'Category', type: 'select', value: e.category, options: CATEGORIES.map((c) => ({ value: c, label: c })) })}
        <div class="form-grid">
          ${field({ name: 'date', label: 'Date', type: 'date', value: e.date, min: todayISO(), required: true })}
          ${field({ name: 'startTime', label: 'Starts', type: 'time', value: e.startTime, required: true })}
          ${field({ name: 'endTime', label: 'Ends (optional)', type: 'time', value: e.endTime })}
        </div>
        ${field({ name: 'venueId', label: 'Venue', type: 'select', value: venueValue, options: venueOptions(), required: true, hint: 'Venues on Byabereyehe are asked to confirm they are hosting you.' })}
        <div id="custom-venue" class="stack"${venueValue === 'custom' ? '' : html` hidden`}>
          ${field({ name: 'venueName', label: 'Place name', value: e.venueId ? '' : e.venueName || '', placeholder: 'e.g. Garden behind the hotel' })}
          ${field({ name: 'area', label: 'Area', type: 'select', value: e.area && AREAS[e.area] ? e.area : 'Kimihurura', options: Object.keys(AREAS).map((a) => ({ value: a, label: a })) })}
        </div>
        ${field({ name: 'description', label: 'Description', type: 'textarea', rows: 5, value: e.description, required: true, hint: 'What happens, who is playing, dress code, age limit.' })}
        <div class="cover-box" id="cover-box"><span>${e.coverName ? `🖼️ ${e.coverName}` : '🖼️ Cover image'}</span></div>
        ${field({ name: 'cover', label: 'Cover image (optional)', type: 'file', hint: 'Demo: the picture isn’t uploaded — listings use a placeholder for now.' })}
      </fieldset>

      <fieldset class="panel stack-lg"${readOnly ? html` disabled` : ''}>
        <legend class="sub-title">Tickets</legend>
        <p class="small">Byabereyehe adds a ${getConfig().commissions.ticketingFee}% service fee at checkout; you receive the ticket price. Use price 0 for free entry.</p>
        <div id="tt-rows"></div>
        <span class="field-error" id="err-ticketTypes" hidden></span>
        <button type="button" class="btn btn-outline btn-sm" data-action="add-row" data-kind="tt">➕ Add ticket type</button>
      </fieldset>

      <fieldset class="panel stack-lg"${readOnly ? html` disabled` : ''}>
        <legend class="sub-title">Table packages (optional)</legend>
        <div id="tp-rows"></div>
        <button type="button" class="btn btn-outline btn-sm" data-action="add-row" data-kind="tp">➕ Add table package</button>
      </fieldset>

      ${readOnly ? '' : html`<div class="row sticky-actions">
        ${!event || ['draft', 'rejected'].includes(event.status)
          ? html`<button type="submit" class="btn btn-outline" value="draft">Save draft</button><button type="submit" class="btn btn-amber" value="submit">Submit for review →</button>`
          : html`<button type="submit" class="btn btn-amber" value="save">Save changes</button>`}
      </div>`}
      <div id="form-result" aria-live="polite"></div>
    </form>`;
}

function statusNotice() {
  if (!event) return '';
  const st = displayStatus(event);
  const map = {
    draft: html`<p class="notice">${statusPill('draft')} Only you can see this. Submit it when it's ready.</p>`,
    rejected: html`<p class="notice">${statusPill('rejected')} Not approved: <b>${event.reason}</b>. Fix it and submit again.</p>`,
    pending: html`<div class="notice">${statusPill('pending', 'Waiting for review')} The Byabereyehe team is reviewing this event. <button type="button" class="btn btn-outline btn-sm" data-action="withdraw">Withdraw to edit</button></div>`,
    live: html`<p class="notice">${statusPill('live')} This event is public. <a href="${url('event', { id: event.id })}">Open the listing</a>. Changes go live straight away and the team is told.</p>`,
    past: html`<p class="notice">${statusPill('past')} This event has ended, so it can't be edited.</p>`,
    cancelled: html`<p class="notice">${statusPill('cancelled')} Cancelled: ${event.reason}</p>`,
  };
  return map[st];
}

function rowRules(kind, rows, strict) {
  const map = {};
  rows.forEach((r, i) => {
    const filled = Object.values(r).some((v, k) => k > 0 && v !== '');
    if (!filled && !strict) return;
    map[`${kind}_name_${i}`] = [rules.required('Name it.')];
    map[`${kind}_price_${i}`] = [rules.required('Price?'), rules.min(0, 'No negatives.')];
    map[`${kind}_qty_${i}`] = [rules.required('How many?'), rules.min(1, 'At least 1.')];
    if (kind === 'tp') map[`${kind}_guests_${i}`] = [rules.required('Guests?'), rules.min(1, 'At least 1.')];
  });
  return map;
}

function draw() {
  const st = event ? displayStatus(event) : 'new';
  const readOnly = ['pending', 'past', 'cancelled'].includes(st);
  $('#page-title').textContent = event ? event.title : 'New event';
  if (event) $('#page-lead').textContent = 'Edit the details, tickets and table packages.';
  render($('#page-root'), html`${statusNotice()}${formHTML(readOnly)}`);
  drawRows();
}

async function onSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const intent = e.submitter ? e.submitter.value : 'draft';
  tickets = readRows('tt'); packages = readRows('tp');
  const strict = intent !== 'draft';
  const data0 = Object.fromEntries(new FormData(form));
  const candidate = { ...data0, ticketTypes: tickets.filter((t) => t.name), tablePackages: packages.filter((t) => t.name) };
  const problems = strict ? eventProblems(candidate) : (String(data0.title || '').trim().length < 4 ? { title: 'Give the event a title (at least 4 characters).' } : {});
  const ruleMap = {
    ...Object.fromEntries(['title', 'category', 'date', 'startTime', 'venueId', 'venueName', 'description', 'ticketTypes'].map((n) => [n, [() => problems[n] || '']])),
    endTime: [(v, d) => (v && d.startTime && v === d.startTime ? 'End time must differ from the start.' : '')],
    ...rowRules('tt', tickets, strict && tickets.length === 1),
    ...rowRules('tp', packages, false),
  };
  const data = validateForm(form, ruleMap);
  if (!data) { toast('Check the highlighted fields'); return; }
  const coverName = data.cover ? data.cover.split(/[\\/]/).pop() : event?.coverName || '';
  try {
    const saved = await saveEvent(user, { ...data, coverName, ticketTypes: candidate.ticketTypes, tablePackages: candidate.tablePackages }, event ? event.id : null);
    if (intent === 'submit') {
      await submitEvent(user, saved.id);
      toast('Submitted — the team will review it');
      window.location.href = url('organizer/events', { status: 'pending' });
      return;
    }
    clearErrors(form);
    toast(intent === 'save' ? 'Changes saved' : 'Draft saved');
    setParams({ id: saved.id });
    event = await getOwnEvent(user, saved.id);
    tickets = event.ticketTypes.map((t) => ({ ...t })); packages = event.tablePackages.map((t) => ({ ...t }));
    draw();
  } catch (err) {
    render($('#form-result'), html`<p class="form-error" role="alert">${err.message}</p>`);
  }
}

async function main() {
  const ctx = initShell('organizer/event-edit', { crumbs: [{ label: 'Dashboard', href: url('organizer/dashboard') }, { label: 'My events', href: url('organizer/events') }], back: url('organizer/events') });
  if (!ctx) return;
  user = ctx.user;
  venues = await listVenues();
  const id = param('id');
  if (id) {
    event = await getOwnEvent(user, id);
    if (!event) {
      render($('#page-root'), emptyState({ title: "We couldn't find that event", text: 'It may have been deleted.', action: html`<a class="btn btn-amber" href="${url('organizer/events')}">My events</a>` }));
      return;
    }
  }
  tickets = event ? event.ticketTypes.map((t) => ({ ...t })) : [{ id: '', name: 'Regular', price: '', qty: '' }];
  packages = event ? event.tablePackages.map((t) => ({ ...t })) : [];
  draw();

  const root = $('#page-root');
  root.addEventListener('submit', onSubmit);
  root.addEventListener('change', (e) => {
    if (e.target.name === 'venueId') $('#custom-venue').hidden = e.target.value !== 'custom';
    if (e.target.name === 'cover' && e.target.files[0]) render($('#cover-box'), html`<span>🖼️ ${e.target.files[0].name} <span class="demo-tag">Demo</span></span>`);
  });
  onAction(root, {
    'add-row'(btn) {
      tickets = readRows('tt'); packages = readRows('tp');
      if (btn.dataset.kind === 'tt') tickets.push({ id: '', name: '', price: '', qty: '' });
      else packages.push({ id: '', name: '', price: '', guests: 4, qty: '' });
      drawRows();
      const rows = $$(`[data-row="${btn.dataset.kind}"]`);
      rows[rows.length - 1].querySelector('input').focus();
    },
    async 'remove-row'(btn) {
      const kind = btn.dataset.kind;
      const i = Number(btn.dataset.index);
      tickets = readRows('tt'); packages = readRows('tp');
      const list = kind === 'tt' ? tickets : packages;
      const row = list[i];
      if (row.name && !await confirmAction({ title: `Remove “${row.name}”?`, message: 'It’s removed when you save.', confirmLabel: 'Remove', danger: true })) return;
      list.splice(i, 1);
      drawRows();
    },
    async withdraw() {
      if (!await confirmAction({ title: 'Withdraw from review?', message: 'It goes back to your drafts so you can edit it.', confirmLabel: 'Withdraw' })) return;
      await withdrawEvent(user, event.id);
      event = await getOwnEvent(user, event.id);
      toast('Moved back to drafts');
      draw();
    },
  });
}

main();
