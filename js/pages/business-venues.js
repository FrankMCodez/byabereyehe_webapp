/**
 * Business owner: my venues (live, in review, rejected) and a form to add a
 * new venue, which goes to the System Admin approval queue.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { AREAS } from '../data/map-layers.js';
import { listOwnedVenues, createVenue, seatCount, VENUE_CATEGORIES } from '../services/venues.js';
import { field, validateForm, rules, clearErrors } from '../components/form-field.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { loadingBlock, errorBlock } from '../components/data-table.js';
import { toast } from '../components/toast.js';

let user;

async function drawList() {
  const venues = await listOwnedVenues(user.id);
  render($('#venue-list'), venues.length ? html`<div class="grid">${venues.map((v) => html`
    <article class="card">
      <div class="card-top">
        ${statusPill(v.status === 'pending' ? 'pending' : v.status, v.status === 'pending' ? 'In review' : '')} ${v.demo ? html`<span class="demo-tag">Demo</span>` : ''}
        <h3>${v.name}</h3>
        <div class="meta">📍 ${v.area}<br>${v.category}</div>
        <p class="small">Capacity ${v.capacity || '—'} · ${(v.tables || []).length} table types · ${seatCount(v)} seats</p>
        ${v.status === 'rejected' ? html`<p class="notice">Not approved: ${v.reason}</p>` : ''}
      </div>
      <div class="card-actions">
        <a class="btn btn-amber btn-sm" href="${url('business/venue-edit', { id: v.id })}">Edit profile & tables</a>
        ${v.status === 'live' ? html`<a class="btn btn-outline btn-sm" href="${url('venue', { id: v.id })}">Public page</a>` : ''}
      </div>
    </article>`)}</div>`
    : emptyState({ title: 'No venues yet', text: 'Add your venue below. The team checks it before it goes public.' }));
}

async function main() {
  const ctx = initShell('business/venues');
  if (!ctx) return;
  user = ctx.user;
  render($('#page-root'), html`
    <div id="venue-list">${loadingBlock('Loading venues…')}</div>
    <section class="panel mt-3" id="add-venue" aria-labelledby="add-title">
      <h2 id="add-title">Add a venue</h2>
      <p class="small">New venues are reviewed by the Byabereyehe team before they appear in Discover and on the map.</p>
      <form class="form" id="venue-form" novalidate>
        ${field({ name: 'name', label: 'Venue name', required: true })}
        <div class="form-grid">
          ${field({ name: 'category', label: 'Type', type: 'select', options: VENUE_CATEGORIES.map((c) => ({ value: c, label: c })) })}
          ${field({ name: 'areaKey', label: 'Area', type: 'select', value: user.area in AREAS ? user.area : 'Kimihurura', options: Object.keys(AREAS).map((a) => ({ value: a, label: a })), hint: 'Map pins are placed at the neighbourhood, not the exact address.' })}
          ${field({ name: 'capacity', label: 'Capacity (guests)', type: 'number', min: 1, required: true, inputmode: 'numeric' })}
        </div>
        ${field({ name: 'about', label: 'Description', type: 'textarea', required: true, hint: 'What it is like, music, food, dress code.' })}
        <button class="btn btn-amber" type="submit">Submit for review</button>
      </form>
    </section>`);
  try { await drawList(); } catch { render($('#venue-list'), errorBlock("Couldn't load your venues.")); }

  $('#venue-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const data = validateForm(form, { name: [rules.required(), rules.minLength(3)], capacity: [rules.required(), rules.min(1, 'At least 1 guest.')], about: [rules.required(), rules.minLength(20, 'Write at least 20 characters.')] });
    if (!data) return;
    try {
      await createVenue(user, data);
      form.reset(); clearErrors(form);
      toast('Venue sent for review');
      drawList();
    } catch (err) { toast(err.message); }
  });
  onAction($('#page-root'), { retry: drawList });
}

main();
