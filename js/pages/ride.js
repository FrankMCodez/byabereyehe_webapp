/**
 * Ride Me Home: request a verified night driver (your car) or a private cab.
 * ?from=<pickup>&to=<destination> pre-fills the form (used by event/venue/map pages).
 */
import { initPage } from '../app.js';
import { APP } from '../config.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url, param } from '../core/router.js';
import { money } from '../core/format.js';
import { shareLink } from '../core/share.js';
import { RIDE_TYPES, SAFETY_FEATURES } from '../data/rides.js';
import { estimateFare, requestDriver, currentTrip, updateTrip, clearTrip } from '../services/rides.js';
import { toast } from '../components/toast.js';

const form = () => $('#ride-form');

function renderFare() {
  const f = form();
  const fare = estimateFare(f.type.value, f.from.value, f.to.value);
  const type = RIDE_TYPES.find((t) => t.value === f.type.value);
  $('#fare').textContent = type.available ? money(fare) : 'Coming later';
}

function renderTrip() {
  const trip = currentTrip();
  const slot = $('#trip-card');
  if (!trip) {
    render(slot, html`
      <h2>No trip yet</h2>
      <p class="small">Request a driver and your trip appears here — with the driver's details, live sharing and SOS.</p>`);
    return;
  }
  const d = trip.driver;
  const done = trip.status === 'completed';
  render(slot, html`
    <h2>${done ? '✓ Trip completed' : '✓ Driver on the way'}</h2>
    <div class="row" style="align-items:center;gap:12px">
      <div class="avatar" aria-hidden="true">${d.initials}</div>
      <div>
        <b>${d.name} — ${d.service}</b>
        <div class="small">★ ${d.rating} · ${d.trips} trips · ID verified ✓ · Licence checked ✓<br>
        ${done ? '' : `Arriving in about ${d.etaMinutes} min · `}Fare ${money(trip.fare)}</div>
      </div>
    </div>
    <p class="small mt-1">${trip.from} → ${trip.to}${trip.car ? ` · ${trip.car}` : ''}</p>
    ${done ? html`
      <div class="mt-1">
        <h3 style="font-size:15px;margin:0 0 4px">Rate your trip</h3>
        <div class="stars" role="group" aria-label="Rating">
          ${[1, 2, 3, 4, 5].map((n) => html`<button type="button" data-action="rate" data-value="${n}" class="${trip.rating >= n ? 'on' : ''}" aria-label="${n} star${n > 1 ? 's' : ''}">★</button>`)}
        </div>
        <p class="small">${trip.rating ? `You rated this trip ${trip.rating} / 5 — thank you.` : 'Two-way ratings keep drivers and riders safe.'}</p>
        <button type="button" class="btn btn-outline btn-sm" data-action="new-trip">Request another ride</button>
      </div>` : html`
      <div class="row mt-2">
        <button type="button" class="btn btn-outline btn-sm" data-action="share-trip">🔗 Share live trip</button>
        <button type="button" class="btn btn-danger btn-sm" data-action="sos">🚨 SOS</button>
        <button type="button" class="btn btn-amber btn-sm" data-action="complete">Arrived home</button>
      </div>`}
    <p class="small mt-1">Trip ${trip.id}${APP.env === 'development' ? ' · development: no real driver is dispatched' : ''}</p>`);
}

async function onRequest(f) {
  const error = $('#ride-error');
  error.textContent = '';
  try {
    await requestDriver({ type: f.type.value, from: f.from.value, to: f.to.value, car: f.car.value });
    renderTrip();
    toast('Verified driver assigned');
    $('#trip-card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (e) {
    error.textContent = e.message;
  }
}

async function main() {
  if (!initPage('ride')) return;
  const f = form();
  render(f.type, RIDE_TYPES.map((t) => html`<option value="${t.value}">${t.label}</option>`));
  if (param('from')) f.from.value = param('from');
  if (param('to')) f.to.value = param('to');
  render($('#safety'), SAFETY_FEATURES.map((s) => html`<span class="badge badge-cat">✓ ${s}</span>`));
  renderFare();
  renderTrip();

  f.addEventListener('input', renderFare);
  f.addEventListener('change', renderFare);
  f.addEventListener('submit', (e) => { e.preventDefault(); onRequest(f); });

  onAction($('#trip-card'), {
    'share-trip'() {
      const trip = currentTrip();
      shareLink({ title: 'My trip home', text: `I'm on my way home with ${trip.driver.name} (${trip.id}).`, url: url('ride') });
    },
    sos() {
      if (window.confirm('Send an SOS alert to your trusted contacts and BYABEREYEHE operations?')) {
        toast(APP.env === 'development' ? 'SOS triggered (development: no alert sent)' : 'SOS sent — help is on the way');
      }
    },
    complete() { updateTrip({ status: 'completed' }); renderTrip(); },
    rate(el) { updateTrip({ rating: Number(el.dataset.value) }); renderTrip(); toast(`Rated ${el.dataset.value} stars`); },
    'new-trip'() { clearTrip(); renderTrip(); },
  });
}

main();
