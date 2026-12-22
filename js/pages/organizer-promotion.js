/**
 * Organizer promotion: sponsored listing (boost) requests, share links for
 * live events, and discount codes.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { money } from '../core/format.js';
import { shareLink } from '../core/share.js';
import { listOrganizerEvents, displayStatus, dateLabel, byDate } from '../services/events.js';
import { listCodes, createCode, setCodeActive, deleteCode, CODE_PATTERN } from '../services/discounts.js';
import { listPromotions, requestPromotion, weeklyFee, PROMO_WEEKS } from '../services/promotions.js';
import { field, validateForm, rules, clearErrors } from '../components/form-field.js';
import { dataTable } from '../components/data-table.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

let user;
let events = [];

const promotable = () => events.filter((e) => ['live', 'pending'].includes(displayStatus(e)));
const live = () => events.filter((e) => displayStatus(e) === 'live');

async function drawBoost() {
  const requests = await listPromotions(user.id);
  render($('#boost'), html`
    <p class="small">Sponsored events appear first on Discover and in the Tonight rail. ${money(weeklyFee())} per week. <span class="demo-tag">Demo</span> No payment is taken.</p>
    ${promotable().length ? html`
      <form class="form" id="boost-form" novalidate>
        ${field({ name: 'subjectId', label: 'Event', type: 'select', options: promotable().map((e) => ({ value: e.id, label: `${e.title} · ${dateLabel(e)}` })) })}
        ${field({ name: 'weeks', label: 'Run it for', type: 'radio', value: 1, options: PROMO_WEEKS.map((w) => ({ value: w, label: `${w} week${w > 1 ? 's' : ''} · ${money(weeklyFee() * w)}` })) })}
        <button type="submit" class="btn btn-amber">Request sponsored listing</button>
      </form>` : emptyState({ title: 'Nothing to promote yet', text: 'Live events and events in review can be promoted.' })}
    ${requests.length ? html`<h3 class="sub-title">Your requests</h3>${dataTable({
      caption: 'Sponsored listing requests',
      columns: [{ label: 'Event', key: 'title' }, { label: 'Length', render: (r) => `${r.weeks} wk` }, { label: 'Fee', align: 'end', render: (r) => money(r.fee) }, { label: 'Status', render: (r) => statusPill(r.status, r.status === 'requested' ? 'Waiting for approval' : '') }],
      rows: requests,
    })}` : ''}`);
}

function drawShare() {
  render($('#share'), live().length
    ? html`<ul class="link-list">${live().map((e) => html`
        <li><span><b>${e.title}</b><span class="small">${dateLabel(e)}</span></span>
          <span class="row"><button type="button" class="btn btn-outline btn-sm" data-action="share" data-id="${e.id}">🔗 Share</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="copy" data-id="${e.id}">Copy link</button></span></li>`)}</ul>`
    : emptyState({ title: 'No live events', text: 'Share links appear once an event is approved.' }));
}

async function drawCodes() {
  const codes = await listCodes(user.id);
  const eventName = (id) => (id ? (events.find((e) => e.id === id) || {}).title || 'Removed event' : 'All my events');
  render($('#codes'), dataTable({
    caption: 'Discount codes',
    columns: [
      { label: 'Code', render: (c) => html`<span class="booking-ref">${c.code}</span>` },
      { label: 'Discount', render: (c) => `${c.percent}%` },
      { label: 'For', render: (c) => eventName(c.eventId) },
      { label: 'Used', render: (c) => `${c.uses}${c.maxUses ? ` / ${c.maxUses}` : ''}` },
      { label: 'Status', render: (c) => statusPill(c.active ? 'active' : 'closed', c.active ? 'Active' : 'Paused') },
      { label: 'Actions', align: 'end', render: (c) => html`<span class="row">
        <button type="button" class="btn btn-outline btn-sm" data-action="toggle-code" data-id="${c.id}" data-active="${c.active ? '1' : ''}">${c.active ? 'Pause' : 'Resume'}</button>
        <button type="button" class="btn btn-outline btn-sm" data-action="delete-code" data-id="${c.id}" data-code="${c.code}">Delete</button></span>` },
    ],
    rows: codes,
    empty: { title: 'No discount codes', text: 'Create one below for early birds, partners or students.' },
  }));
}

async function main() {
  const ctx = initShell('organizer/promotion');
  if (!ctx) return;
  user = ctx.user;
  events = (await listOrganizerEvents(user.id)).sort(byDate);
  render($('#page-root'), html`
    <div class="dash-cols">
      <section class="panel" aria-labelledby="boost-title"><h2 id="boost-title">📣 Sponsored listing</h2><div id="boost"></div></section>
      <section class="panel" aria-labelledby="share-title"><h2 id="share-title">🔗 Share links</h2><div id="share"></div></section>
    </div>
    <section class="panel" aria-labelledby="codes-title">
      <h2 id="codes-title">🏷️ Discount codes</h2>
      <div id="codes"></div>
      <h3 class="sub-title">New code</h3>
      <form class="form" id="code-form" novalidate>
        <div class="form-grid">
          ${field({ name: 'code', label: 'Code', required: true, placeholder: 'EARLYBIRD', autocomplete: 'off', hint: '4–12 letters or numbers.' })}
          ${field({ name: 'percent', label: 'Discount %', type: 'number', value: 10, min: 5, max: 90, required: true, inputmode: 'numeric' })}
          ${field({ name: 'maxUses', label: 'Max uses (0 = no limit)', type: 'number', value: 0, min: 0, inputmode: 'numeric' })}
        </div>
        ${field({ name: 'eventId', label: 'Works for', type: 'select', options: [{ value: '', label: 'All my events' }, ...events.filter((e) => ['draft', 'pending', 'live'].includes(displayStatus(e))).map((e) => ({ value: e.id, label: e.title }))] })}
        <button type="submit" class="btn btn-amber">Create code</button>
      </form>
    </section>`);
  drawBoost(); drawShare(); drawCodes();

  const root = $('#page-root');
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.id === 'boost-form') {
      const data = validateForm(form, { subjectId: [rules.required('Choose an event.')] });
      if (!data) return;
      try {
        const ev = events.find((x) => x.id === Number(data.subjectId));
        await requestPromotion(user, { kind: 'event', subjectId: ev.id, title: ev.title, weeks: data.weeks });
        toast('Request sent to the Byabereyehe team');
        drawBoost();
      } catch (err) { toast(err.message); }
    }
    if (form.id === 'code-form') {
      form.elements.code.value = form.elements.code.value.toUpperCase().replace(/\s/g, '');
      const data = validateForm(form, {
        code: [rules.required(), rules.pattern(CODE_PATTERN, 'Use 4–12 letters or numbers, no spaces.')],
        percent: [rules.required(), rules.min(5, 'At least 5%.'), (v) => (Number(v) > 90 ? 'At most 90%.' : '')],
        maxUses: [rules.min(0, 'No negatives.')],
      });
      if (!data) return;
      try {
        await createCode(user, data);
        form.reset(); clearErrors(form);
        toast(`Code ${data.code} created`);
        drawCodes();
      } catch (err) {
        toast(err.message);
      }
    }
  });
  onAction(root, {
    share(btn) { const ev = events.find((x) => x.id === Number(btn.dataset.id)); shareLink({ title: ev.title, text: `${ev.title} — ${dateLabel(ev)}`, url: url('event', { id: ev.id }) }); },
    async copy(btn) {
      const link = new URL(url('event', { id: btn.dataset.id }), window.location.origin).href;
      try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { toast(link); }
    },
    async 'toggle-code'(btn) { await setCodeActive(user, btn.dataset.id, !btn.dataset.active); toast(btn.dataset.active ? 'Code paused' : 'Code resumed'); drawCodes(); },
    async 'delete-code'(btn) {
      if (!await confirmAction({ title: `Delete ${btn.dataset.code}?`, message: 'Guests can no longer use it. Bookings already made keep their discount.', confirmLabel: 'Delete code', danger: true })) return;
      await deleteCode(user, btn.dataset.id); toast('Code deleted'); drawCodes();
    },
  });
}

main();
