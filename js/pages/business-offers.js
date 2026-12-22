/**
 * Business owner: offers at my venues, organizer events asking to be hosted
 * (accept / decline), events already at my venue, and sponsored listing requests.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { money, todayISO } from '../core/format.js';
import { DAYS } from '../data/business.js';
import { listOwnedVenues } from '../services/venues.js';
import { listHostedEvents, dateLabel, displayStatus } from '../services/events.js';
import { respondToHosting } from '../services/organizer.js';
import { listOffers, saveOffer, setOfferActive, deleteOffer } from '../services/business.js';
import { listPromotions, requestPromotion, weeklyFee, PROMO_WEEKS } from '../services/promotions.js';
import { field, validateForm, rules, clearErrors } from '../components/form-field.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { dataTable } from '../components/data-table.js';
import { reasonModal, confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

let user;
let venues = [];
const HOST = { requested: ['pending', 'Waiting for you'], accepted: ['approved', 'Hosting'], declined: ['declined', 'Declined'] };

const dayNames = (days) => (days.length ? DAYS.filter((d) => days.includes(d.key)).map((d) => d.label).join(', ') : 'Every day');
const venueName = (id) => (venues.find((v) => v.id === id) || {}).name || '';

async function drawOffers() {
  const offers = await listOffers({ ownerId: user.id });
  render($('#offer-list'), offers.length ? html`<ul class="link-list">${offers.map((o) => html`
    <li><span><b>${o.title}</b> ${o.demo ? html`<span class="demo-tag">Demo</span>` : ''}<span class="small">${venueName(o.venueId)} · ${dayNames(o.days)}${o.validUntil ? ` · until ${o.validUntil}` : ''}</span><span class="small">${o.details}</span></span>
      <span class="row">${statusPill(o.active && (!o.validUntil || o.validUntil >= todayISO()) ? 'active' : 'closed', o.active ? (o.validUntil && o.validUntil < todayISO() ? 'Ended' : 'Showing') : 'Paused')}
        <button type="button" class="btn btn-outline btn-sm" data-action="toggle-offer" data-id="${o.id}" data-active="${o.active ? '1' : ''}">${o.active ? 'Pause' : 'Show'}</button>
        <button type="button" class="btn btn-outline btn-sm" data-action="delete-offer" data-id="${o.id}" data-title="${o.title}">Delete</button></span></li>`)}</ul>`
    : emptyState({ title: 'No offers yet', text: 'Offers show on your venue page.' }));
}

async function drawHosting() {
  const events = (await Promise.all(venues.map((v) => listHostedEvents(v.id)))).flat().sort((a, b) => a.date.localeCompare(b.date));
  render($('#hosting-list'), events.length ? html`<ul class="link-list">${events.map((e) => html`
    <li><span><b>${e.title}</b><span class="small">${e.organizer} · ${dateLabel(e)} · ${e.venueName}</span><span class="small">Listing: ${displayStatus(e)}</span></span>
      <span class="row">${e.hostStatus && HOST[e.hostStatus] ? statusPill(...HOST[e.hostStatus]) : ''}
        ${e.hostStatus === 'requested' ? html`<button type="button" class="btn btn-amber btn-sm" data-action="host-accept" data-id="${e.id}">Accept</button><button type="button" class="btn btn-outline btn-sm" data-action="host-decline" data-id="${e.id}" data-title="${e.title}">Decline</button>` : ''}
        ${displayStatus(e) === 'live' ? html`<a class="btn btn-outline btn-sm" href="${url('event', { id: e.id })}">View</a>` : ''}</span></li>`)}</ul>`
    : emptyState({ title: 'No organizer events', text: 'When an organizer picks your venue, you are asked to confirm here.' }));
}

async function drawSponsor() {
  const requests = await listPromotions(user.id);
  render($('#sponsor-list'), requests.length ? dataTable({
    caption: 'Sponsored listing requests',
    columns: [{ label: 'Listing', key: 'title' }, { label: 'Length', render: (r) => `${r.weeks} wk` }, { label: 'Fee', align: 'end', render: (r) => money(r.fee) }, { label: 'Status', render: (r) => statusPill(r.status, r.status === 'requested' ? 'Waiting for approval' : '') }],
    rows: requests,
  }) : '');
}

async function main() {
  const ctx = initShell('business/offers');
  if (!ctx) return;
  user = ctx.user;
  venues = (await listOwnedVenues(user.id)).filter((v) => v.status === 'live');
  const venueOpts = venues.map((v) => ({ value: v.id, label: v.name }));
  render($('#page-root'), venues.length ? html`
    <div class="dash-cols">
      <section class="panel" aria-labelledby="offers-title">
        <h2 id="offers-title">🎉 Offers</h2>
        <div id="offer-list"></div>
        <h3 class="sub-title">New offer</h3>
        <form class="form" id="offer-form" novalidate>
          ${venues.length > 1 ? field({ name: 'venueId', label: 'Venue', type: 'select', options: venueOpts }) : html`<input type="hidden" name="venueId" value="${venues[0].id}">`}
          ${field({ name: 'title', label: 'Offer', required: true, placeholder: 'e.g. Ladies night: free entry before 22:00' })}
          ${field({ name: 'details', label: 'Details', type: 'textarea', rows: 2 })}
          <fieldset class="form-field"><legend>Days (none = every day)</legend><div class="check-grid">${DAYS.map((d) => field({ name: `day_${d.key}`, label: d.label, type: 'checkbox' }))}</div></fieldset>
          ${field({ name: 'validUntil', label: 'Runs until (optional)', type: 'date', min: todayISO() })}
          <button type="submit" class="btn btn-amber">Publish offer</button>
        </form>
      </section>
      <section class="panel" id="hosting" aria-labelledby="hosting-title">
        <h2 id="hosting-title">🎤 Organizer events at my venue</h2>
        <div id="hosting-list"></div>
      </section>
    </div>
    <section class="panel" aria-labelledby="sponsor-title">
      <h2 id="sponsor-title">📣 Sponsored listing</h2>
      <p class="small">Sponsored venues appear first in Venues and on the map. ${money(weeklyFee())} per week. <span class="demo-tag">Demo</span> No payment is taken.</p>
      <form class="form" id="sponsor-form" novalidate>
        ${field({ name: 'subjectId', label: 'Venue', type: 'select', options: venueOpts })}
        ${field({ name: 'weeks', label: 'Run it for', type: 'radio', value: 1, options: PROMO_WEEKS.map((w) => ({ value: w, label: `${w} week${w > 1 ? 's' : ''} · ${money(weeklyFee() * w)}` })) })}
        <button type="submit" class="btn btn-amber">Request sponsored listing</button>
      </form>
      <div id="sponsor-list"></div>
    </section>`
    : emptyState({ title: 'No live venue yet', text: 'Offers and hosted events need a venue that has been approved.', action: html`<a class="btn btn-amber" href="${url('business/venues')}">My venues</a>` }));
  if (!venues.length) return;
  drawOffers(); drawHosting(); drawSponsor();

  const root = $('#page-root');
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      if (form.id === 'offer-form') {
        const data = validateForm(form, { title: [rules.required(), rules.minLength(3)] });
        if (!data) return;
        await saveOffer(user, { venueId: data.venueId, title: data.title, details: data.details, validUntil: data.validUntil, days: DAYS.filter((d) => data[`day_${d.key}`]).map((d) => d.key) });
        form.reset(); clearErrors(form);
        toast('Offer published on your venue page');
        drawOffers();
      }
      if (form.id === 'sponsor-form') {
        const data = validateForm(form, {});
        await requestPromotion(user, { kind: 'venue', subjectId: data.subjectId, title: venueName(data.subjectId), weeks: data.weeks });
        toast('Request sent to the Byabereyehe team');
        drawSponsor();
      }
    } catch (err) { toast(err.message); }
  });
  onAction(root, {
    async 'toggle-offer'(btn) { await setOfferActive(user, btn.dataset.id, !btn.dataset.active); toast(btn.dataset.active ? 'Offer paused' : 'Offer showing'); drawOffers(); },
    async 'delete-offer'(btn) {
      if (!await confirmAction({ title: `Delete “${btn.dataset.title}”?`, message: 'It disappears from your venue page.', confirmLabel: 'Delete offer', danger: true })) return;
      await deleteOffer(user, btn.dataset.id); toast('Offer deleted'); drawOffers();
    },
    async 'host-accept'(btn) {
      try { await respondToHosting(user, btn.dataset.id, true); toast('Confirmed — the organizer was told'); drawHosting(); } catch (err) { toast(err.message); }
    },
    async 'host-decline'(btn) {
      const reason = await reasonModal({ title: `Decline hosting “${btn.dataset.title}”?`, message: 'The organizer is told and can pick another venue.', label: 'Reason for the organizer', confirmLabel: 'Decline' });
      if (!reason) return;
      try { await respondToHosting(user, btn.dataset.id, false, reason); toast('Declined — the organizer was told'); drawHosting(); } catch (err) { toast(err.message); }
    },
  });
}

main();
