/**
 * Rides: request Ride Me Home or a private cab, follow the live trip (driver,
 * ETA, SOS, share), rate the driver, and see trip history.
 * ?from=&to= pre-fill the form (from event, venue and map pages).
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url, param } from '../core/router.js';
import { money, shortDate } from '../core/format.js';
import { shareLink } from '../core/share.js';
import { getSettings } from '../services/settings.js';
import { requestRide, demoDispatch, startTrip, completeTrip, cancelTrip, rateTrip, sendSOS, activeTripFor, listTrips, TRIP_LABELS } from '../services/rides.js';
import { rideFormFields, bindRideForm } from '../components/ride-form.js';
import { tripCard } from '../components/trip-card.js';
import { dataTable } from '../components/data-table.js';
import { statusPill } from '../components/status-pill.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

const DISPATCH_DELAY_MS = 3000;   // demo: time before the demo driver is assigned
const ETA_TICK_MS = 4000;         // demo: one simulated minute every 4 seconds
let user;
let etaTimer;
let dispatchTimer;
let etaLeft;

function emergencyContact() {
  const s = getSettings(user.id);
  return s.privacy && s.privacy.shareTrips && s.emergency && s.emergency.name ? s.emergency : null;
}

function drawTrip() {
  const trip = activeTripFor(user.id) || lastCompletedUnrated();
  render($('#trip-card'), tripCard(trip, { etaLeft }));
  $('#request-panel').hidden = !!activeTripFor(user.id);
  clearTimeout(dispatchTimer);
  if (trip && trip.status === 'searching') {
    dispatchTimer = setTimeout(async () => {
      const assigned = await demoDispatch(trip.id);
      if (assigned && assigned.status === 'assigned') {
        startEta(assigned);
        const contact = emergencyContact();
        toast(contact ? `Driver assigned · live trip shared with ${contact.name} (demo)` : 'Driver assigned');
      }
      drawTrip();
      drawHistory();
    }, DISPATCH_DELAY_MS);
  }
}

let ratingTrip = null;   // a completed trip shown for rating after it ends
function lastCompletedUnrated() {
  return ratingTrip;
}

function startEta(trip) {
  clearInterval(etaTimer);
  const elapsed = Math.floor((Date.now() - new Date(trip.assignedAt).getTime()) / ETA_TICK_MS);
  etaLeft = Math.max(0, trip.etaMinutes - elapsed);
  etaTimer = setInterval(() => {
    etaLeft = Math.max(0, etaLeft - 1);
    const current = activeTripFor(user.id);
    if (!current || current.status !== 'assigned') { clearInterval(etaTimer); return; }
    render($('#trip-card'), tripCard(current, { etaLeft }));
    if (etaLeft === 0) { clearInterval(etaTimer); toast('Your driver has arrived'); }
  }, ETA_TICK_MS);
}

async function drawHistory() {
  const trips = (await listTrips({ userId: user.id })).filter((t) => ['completed', 'cancelled'].includes(t.status));
  render($('#trip-history'), dataTable({
    caption: 'Trip history',
    columns: [
      { label: 'Date', render: (t) => shortDate(t.createdAt.slice(0, 10)) },
      { label: 'Route', render: (t) => `${t.from} → ${t.to}` },
      { label: 'Type', render: (t) => (t.type === 'cab' ? 'Private cab' : 'Night driver') },
      { label: 'Driver', render: (t) => t.driverName || '—' },
      { label: 'Fare', align: 'end', render: (t) => (t.status === 'completed' ? money(t.fare) : '—') },
      { label: 'Status', render: (t) => statusPill(t.status, TRIP_LABELS[t.status]) },
      { label: 'Your rating', render: (t) => (t.userRating ? `${'★'.repeat(t.userRating)}` : t.status === 'completed' ? html`<button type="button" class="btn btn-outline btn-sm" data-action="rate-old" data-id="${t.id}">Rate</button>` : '—') },
    ],
    rows: trips,
    empty: { title: 'No trips yet', text: 'Your completed and cancelled trips appear here.' },
  }));
}

const ctx = initShell('user/rides');
if (ctx) {
  user = ctx.user;
  const form = $('#ride-form');
  const s = getSettings(user.id);
  render($('#ride-fields'), rideFormFields({ from: param('from') || '', to: param('to') || (s.preferences && s.preferences.homeArea ? `${s.preferences.homeArea}, Kigali` : ''), car: (s.preferences && s.preferences.car) || '' }));
  bindRideForm(form, {
    async onSubmit(data) {
      try {
        await requestRide(user, data);
        toast('Ride requested');
        drawTrip();
        $('#trip-card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (e) {
        toast(e.message);
      }
    },
  });

  const active = activeTripFor(user.id);
  if (active && active.status === 'assigned') startEta(active);
  drawTrip();
  drawHistory();

  const tripCardEl = $('#trip-card');
  tripCardEl.addEventListener('submit', async (e) => {
    if (!e.target.matches('[data-rating-form]')) return;
    e.preventDefault();
    const stars = e.target.querySelector('input[name=stars]:checked');
    const err = e.target.querySelector('#err-stars');
    if (!stars) { err.textContent = 'Choose 1 to 5 stars.'; err.hidden = false; return; }
    ratingTrip = await rateTrip(ratingTrip.id, { by: 'user', stars: stars.value, comment: e.target.comment.value.trim() });
    toast('Thanks for rating your driver');
    drawTrip();
    drawHistory();
  });

  onAction($('#main'), {
    async 'cancel-trip'() {
      const trip = activeTripFor(user.id);
      if (!trip || !(await confirmAction({ title: 'Cancel this ride?', message: `${trip.from} → ${trip.to}`, confirmLabel: 'Cancel ride', danger: true }))) return;
      await cancelTrip(user, trip.id);
      clearInterval(etaTimer);
      toast('Ride cancelled');
      drawTrip();
      drawHistory();
    },
    'share-trip'() {
      const trip = activeTripFor(user.id);
      shareLink({ title: 'My trip home', text: `I'm on my way home with ${trip.driverName} (${trip.vehicle || 'my car'}): ${trip.from} → ${trip.to}. Trip ${trip.id}.`, url: url('home') });
    },
    async sos() {
      const trip = activeTripFor(user.id);
      if (!(await confirmAction({ title: 'Send an SOS?', message: 'We alert Byabereyehe operations and your emergency contact with your trip details.', confirmLabel: '🚨 Send SOS', danger: true }))) return;
      await sendSOS(user, trip.id);
      toast('SOS sent to operations (demo — no real alert)');
    },
    async 'start-trip'() { clearInterval(etaTimer); await startTrip(activeTripFor(user.id).id); toast('Trip started — safe travels'); drawTrip(); },
    async 'end-trip'() {
      const trip = activeTripFor(user.id);
      const done = await completeTrip(trip.id);
      ratingTrip = done;
      toast(`Trip completed · ${money(done.fare)} charged (demo)`);
      drawTrip();
      drawHistory();
    },
    async 'rate-old'(el) { ratingTrip = (await listTrips({ userId: user.id })).find((t) => t.id === el.dataset.id) || null; drawTrip(); $('#trip-card').scrollIntoView({ behavior: 'smooth' }); },
    'new-trip'() { ratingTrip = null; drawTrip(); },
  });
}
