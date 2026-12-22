/**
 * Business owner: edit a venue (?id=): profile, photos (placeholder), opening
 * hours, table / floor setup and capacity. Saved changes show on the public
 * venue page straight away.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $, $$ } from '../core/dom.js';
import { url, param } from '../core/router.js';
import { AREAS } from '../data/map-layers.js';
import { DAYS } from '../data/business.js';
import { getVenue, updateVenue, seatCount, VENUE_CATEGORIES } from '../services/venues.js';
import { getSettings } from '../services/settings.js';
import { field, validateForm, rules, clearErrors } from '../components/form-field.js';
import { emptyState } from '../components/empty-state.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

let user;
let venue;
let tables = [];
let photos = [];

function tableRows() {
  if (!tables.length) return html`<p class="small">No tables yet. Add the kinds of tables guests can book.</p>`;
  return tables.map((t, i) => html`
    <div class="repeat-row repeat-tb" data-row="tb" data-id="${t.id || ''}">
      ${field({ name: `tb_name_${i}`, label: 'Table type', value: t.name })}
      ${field({ name: `tb_seats_${i}`, label: 'Seats', type: 'number', min: 1, value: t.seats, inputmode: 'numeric' })}
      ${field({ name: `tb_count_${i}`, label: 'How many', type: 'number', min: 1, value: t.count, inputmode: 'numeric' })}
      <button type="button" class="btn btn-outline btn-sm" data-action="remove-table" data-index="${i}" aria-label="Remove ${t.name || 'table'}">✕</button>
    </div>`);
}

function readTables() {
  return $$('[data-row="tb"]').map((row, i) => ({
    id: row.dataset.id || `tb-${Date.now().toString(36)}-${i}`,
    name: row.querySelector(`[name="tb_name_${i}"]`).value.trim(),
    seats: Number(row.querySelector(`[name="tb_seats_${i}"]`).value) || '',
    count: Number(row.querySelector(`[name="tb_count_${i}"]`).value) || '',
  }));
}

function drawTables() {
  render($('#tb-rows'), tableRows());
  $('#seat-hint').textContent = `${seatCount({ tables: readTables() })} seats at tables`;
}

function drawPhotos() {
  render($('#photo-list'), photos.length
    ? html`<ul class="link-list">${photos.map((p, i) => html`<li><span>🖼️ ${p}</span><button type="button" class="btn btn-outline btn-sm" data-action="remove-photo" data-index="${i}">Remove</button></li>`)}</ul>`
    : html`<p class="small">No photos yet.</p>`);
}

function hoursFields() {
  const h = venue.hours || {};
  const defaults = getSettings(user.id).hours || {};
  return html`<div class="hours-grid">${DAYS.map((d) => {
    const day = h[d.key] || { open: defaults.open || '17:00', close: defaults.close || '23:00', closed: d.key === 'mon' && defaults.closedMonday !== false };
    return html`<div class="hours-row" data-day="${d.key}">
      <b>${d.label}</b>
      <label class="check-row"><input type="checkbox" name="closed_${d.key}"${day.closed ? html` checked` : ''}> Closed</label>
      <label><span class="visually-hidden">${d.label} opens</span><input type="time" name="open_${d.key}" value="${day.open || ''}"${day.closed ? html` disabled` : ''}></label>
      <label><span class="visually-hidden">${d.label} closes</span><input type="time" name="close_${d.key}" value="${day.close || ''}"${day.closed ? html` disabled` : ''}></label>
      <span class="field-error" id="err-open_${d.key}" hidden></span>
    </div>`;
  })}</div>`;
}

function draw() {
  $('#page-title').textContent = venue.name;
  render($('#page-root'), html`
    ${venue.demo ? html`<p class="notice"><span class="demo-tag">Demo</span> This is a made-up venue for the demo. Edits are saved on this device only.</p>` : ''}
    <form class="form stack-lg" id="venue-form" novalidate>
      <fieldset class="panel stack-lg">
        <legend class="sub-title">Profile</legend>
        ${field({ name: 'name', label: 'Venue name', value: venue.name, required: true })}
        <div class="form-grid">
          ${field({ name: 'category', label: 'Type', type: 'select', value: venue.category, options: [...new Set([venue.category, ...VENUE_CATEGORIES])].map((c) => ({ value: c, label: c })) })}
          ${field({ name: 'areaKey', label: 'Area', type: 'select', value: venue.areaKey || 'Kacyiru', options: Object.keys(AREAS).map((a) => ({ value: a, label: a })), hint: 'Approximate map position.' })}
        </div>
        ${field({ name: 'about', label: 'Description', type: 'textarea', rows: 4, value: venue.about, required: true })}
        ${field({ name: 'avgSpend', label: 'Average spend per guest (RWF)', type: 'number', min: 0, step: 500, value: venue.avgSpend || '', inputmode: 'numeric', hint: 'Used to estimate revenue from checked-in tables on your dashboard.' })}
      </fieldset>

      <fieldset class="panel stack-lg">
        <legend class="sub-title">Photos</legend>
        <div id="photo-list"></div>
        ${field({ name: 'photo', label: 'Add a photo', type: 'file', hint: 'Demo: photos aren’t uploaded — only the file name is kept.' })}
      </fieldset>

      <fieldset class="panel stack-lg">
        <legend class="sub-title">Opening hours</legend>
        ${hoursFields()}
      </fieldset>

      <fieldset class="panel stack-lg">
        <legend class="sub-title">Tables & capacity</legend>
        <div id="tb-rows"></div>
        <button type="button" class="btn btn-outline btn-sm" data-action="add-table">➕ Add table type</button>
        ${field({ name: 'capacity', label: 'Total capacity (guests)', type: 'number', min: 1, value: venue.capacity || '', required: true, inputmode: 'numeric' })}
        <p class="small" id="seat-hint"></p>
      </fieldset>

      <div class="row sticky-actions">
        <button class="btn btn-amber" type="submit">Save changes</button>
        ${venue.status === 'live' ? html`<a class="btn btn-outline" href="${url('venue', { id: venue.id })}">View public page</a>` : ''}
      </div>
    </form>`);
  drawTables();
  drawPhotos();
}

async function save(e) {
  e.preventDefault();
  const form = e.target;
  tables = readTables();
  const ruleMap = {
    name: [rules.required(), rules.minLength(3)],
    about: [rules.required(), rules.minLength(20, 'Write at least 20 characters.')],
    capacity: [rules.required(), rules.min(1, 'At least 1 guest.')],
    avgSpend: [rules.min(0, 'No negatives.')],
  };
  tables.forEach((t, i) => {
    ruleMap[`tb_name_${i}`] = [rules.required('Name it.')];
    ruleMap[`tb_seats_${i}`] = [rules.required('Seats?'), rules.min(1, 'At least 1.')];
    ruleMap[`tb_count_${i}`] = [rules.required('How many?'), rules.min(1, 'At least 1.')];
  });
  DAYS.forEach((d) => {
    ruleMap[`open_${d.key}`] = [(v, all) => (!all[`closed_${d.key}`] && (!v || !all[`close_${d.key}`]) ? 'Set both times, or tick Closed.' : '')];
  });
  const data = validateForm(form, ruleMap);
  if (!data) { toast('Check the highlighted fields'); return; }
  const hours = Object.fromEntries(DAYS.map((d) => [d.key, { open: data[`open_${d.key}`] || '', close: data[`close_${d.key}`] || '', closed: !!data[`closed_${d.key}`] }]));
  try {
    venue = await updateVenue(user, venue.id, {
      name: data.name, category: data.category, areaKey: data.areaKey, area: `${data.areaKey}, Kigali`, about: data.about,
      avgSpend: Number(data.avgSpend) || 0, capacity: Number(data.capacity), tables, hours, photos,
    });
    clearErrors(form);
    toast('Venue saved — your public page is updated');
    draw();
  } catch (err) { toast(err.message); }
}

async function main() {
  const ctx = initShell('business/venue-edit', { crumbs: [{ label: 'Dashboard', href: url('business/dashboard') }, { label: 'My venues', href: url('business/venues') }], back: url('business/venues') });
  if (!ctx) return;
  user = ctx.user;
  venue = await getVenue(param('id'), { any: true });
  if (!venue || venue.ownerId !== user.id) {
    render($('#page-root'), emptyState({ title: "We couldn't find that venue", text: 'Pick one of your venues.', action: html`<a class="btn btn-amber" href="${url('business/venues')}">My venues</a>` }));
    return;
  }
  tables = (venue.tables || []).map((t) => ({ ...t }));
  photos = [...(venue.photos || [])];
  draw();
  const root = $('#page-root');
  root.addEventListener('submit', save);
  root.addEventListener('input', (e) => { if (e.target.name && e.target.name.startsWith('tb_')) $('#seat-hint').textContent = `${seatCount({ tables: readTables() })} seats at tables`; });
  root.addEventListener('change', (e) => {
    const m = e.target.name && e.target.name.match(/^closed_(\w+)$/);
    if (m) $$(`[name="open_${m[1]}"], [name="close_${m[1]}"]`).forEach((el) => { el.disabled = e.target.checked; });
    if (e.target.name === 'photo' && e.target.files[0]) {
      photos.push(e.target.files[0].name);
      e.target.value = '';
      drawPhotos();
      toast('Photo added — save to keep it');
    }
  });
  onAction(root, {
    'add-table'() { tables = readTables(); tables.push({ id: '', name: '', seats: 4, count: 1 }); drawTables(); const rows = $$('[data-row="tb"]'); rows[rows.length - 1].querySelector('input').focus(); },
    async 'remove-table'(btn) {
      tables = readTables();
      const t = tables[Number(btn.dataset.index)];
      if (t.name && !await confirmAction({ title: `Remove “${t.name}”?`, message: 'It’s removed when you save.', confirmLabel: 'Remove', danger: true })) return;
      tables.splice(Number(btn.dataset.index), 1); drawTables();
    },
    async 'remove-photo'(btn) {
      if (!await confirmAction({ title: 'Remove this photo?', message: photos[Number(btn.dataset.index)], confirmLabel: 'Remove', danger: true })) return;
      photos.splice(Number(btn.dataset.index), 1); drawPhotos();
    },
  });
}

main();
