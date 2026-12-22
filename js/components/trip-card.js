/**
 * Live trip panel for the rider: searching → driver on the way → on the way
 * home → completed (rate the driver). Actions use data-action:
 * cancel-trip | share-trip | sos | start-trip | end-trip | rate | submit-rating | new-trip
 */
import { html } from '../core/dom.js';
import { money } from '../core/format.js';
import { TRIP_LABELS, driverStats } from '../services/rides.js';
import { statusPill } from './status-pill.js';

const STATUS_PILL = { searching: ['pending', 'Searching'], assigned: ['confirmed', 'Accepted'], 'on-trip': ['active', 'In progress'], completed: ['completed', 'Done'], cancelled: ['cancelled', 'Cancelled'] };

function driverBlock(trip) {
  if (!trip.driverId) return '';
  const stats = driverStats(trip.driverId);
  const initials = trip.driverName.split(' ').map((p) => p[0]).slice(0, 2).join('');
  return html`
    <div class="driver-row">
      <span class="avatar" aria-hidden="true">${initials}</span>
      <div>
        <b>${trip.driverName}</b> ${stats.verified ? statusPill('verified') : statusPill('unverified', 'Verification pending')}
        <p class="small">${trip.type === 'cab' ? 'Private cab' : 'Night driver (Umusare)'} · ${trip.vehicle || ''}<br>
        ${stats.rating ? `★ ${stats.rating} from ${stats.trips} trips` : 'New on Byabereyehe — no ratings yet'}</p>
      </div>
    </div>`;
}

export function tripCard(trip, { etaLeft } = {}) {
  if (!trip) {
    return html`<h2>No trip in progress</h2><p class="small">Request a ride and it appears here — with your driver's details, live sharing and SOS.</p>`;
  }
  const head = html`
    <div class="trip-head">
      <h2>${TRIP_LABELS[trip.status]}</h2>
      ${statusPill(...STATUS_PILL[trip.status])}
    </div>
    <p class="small">${trip.from} → ${trip.to} · ${money(trip.fare)} · ${trip.id}</p>`;

  if (trip.status === 'searching') {
    return html`${head}
      <div class="loading-block" role="status"><span class="spinner" aria-hidden="true"></span>Finding a verified driver near you… <span class="demo-tag">Demo dispatch</span></div>
      <button type="button" class="btn btn-outline btn-sm" data-action="cancel-trip">Cancel request</button>`;
  }
  if (trip.status === 'assigned' || trip.status === 'on-trip') {
    const arriving = trip.status === 'assigned';
    return html`${head}
      ${driverBlock(trip)}
      ${arriving ? html`
        <div class="eta">
          <span class="small">Arriving in</span>
          <b>${etaLeft !== undefined ? (etaLeft > 0 ? `about ${etaLeft} min` : 'now — your driver is here') : `about ${trip.etaMinutes} min`}</b>
          <progress class="eta-progress" max="100" value="${Math.round(100 - ((etaLeft ?? trip.etaMinutes) / trip.etaMinutes) * 100)}" aria-label="Driver arrival progress"></progress>
        </div>
        <p class="small">Check the driver's ID matches before handing over your keys.</p>` : html`<p class="small">Trip started. Your live trip is shared with your emergency contact if you turned that on in Settings.</p>`}
      <div class="row">
        <button type="button" class="btn btn-outline btn-sm" data-action="share-trip">🔗 Share live trip</button>
        <button type="button" class="btn btn-danger btn-sm" data-action="sos">🚨 SOS</button>
        ${arriving
          ? html`<button type="button" class="btn btn-amber btn-sm" data-action="start-trip">I'm in — start trip</button>
                 <button type="button" class="btn btn-outline btn-sm" data-action="cancel-trip">Cancel</button>`
          : html`<button type="button" class="btn btn-amber btn-sm" data-action="end-trip">I'm home — end trip</button>`}
      </div>
      <p class="small">Demo: in the live app your driver starts and ends the trip.</p>`;
  }
  if (trip.status === 'completed') {
    return html`${head}
      ${driverBlock(trip)}
      ${trip.userRating
        ? html`<p class="success"><b>You rated this trip ${trip.userRating} / 5.</b> ${trip.userComment ? html`<br>“${trip.userComment}”` : ''}</p>`
        : html`
          <form class="form" data-rating-form novalidate>
            <fieldset class="form-field field-radio">
              <legend>Rate ${trip.driverName || 'your driver'}</legend>
              <div class="stars" role="radiogroup" aria-label="Rating">
                ${[1, 2, 3, 4, 5].map((n) => html`<label class="star"><input type="radio" name="stars" value="${n}" class="visually-hidden"><span aria-hidden="true">★</span><span class="visually-hidden">${n} star${n > 1 ? 's' : ''}</span></label>`)}
              </div>
              <span class="field-error" id="err-stars" hidden></span>
            </fieldset>
            <div class="form-field"><label for="f-comment">Comment (optional)</label><textarea id="f-comment" name="comment" rows="2"></textarea></div>
            <button type="submit" class="btn btn-amber btn-sm">Submit rating</button>
          </form>`}
      <button type="button" class="btn btn-outline btn-sm" data-action="new-trip">Request another ride</button>`;
  }
  return html`${head}<button type="button" class="btn btn-outline btn-sm" data-action="new-trip">Request a new ride</button>`;
}
