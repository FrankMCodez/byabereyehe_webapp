/**
 * Event detail (?id=): details, tickets / table booking, save, add to a group
 * plan, share, venue and Ride Me Home links.
 */
import { initPage } from '../app.js';
import { APP } from '../config.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url, param } from '../core/router.js';
import { shareLink } from '../core/share.js';
import { getEvent, dateLabel, isPast } from '../services/events.js';
import { isSaved, toggleSaved } from '../services/saved.js';
import { listPlans, addEventToPlan } from '../services/plans.js';
import { isEnabled } from '../services/platform.js';
import { ticketsLeft, packagesLeft } from '../services/bookings.js';
import { money } from '../core/format.js';
import { currentUser } from '../services/auth.js';
import { sourceBadge } from '../components/source-badge.js';
import { eventBookingPanel, bindBookingForm } from '../components/booking-form.js';
import { emptyState } from '../components/empty-state.js';
import { toast } from '../components/toast.js';

let event;
let user;

async function planPanel() {
  const saved = isSaved(event.id);
  const plans = user && user.role === 'user' ? await listPlans(user.id) : [];
  return html`
    <div class="panel">
      <h2>Plan with friends</h2>
      <div class="stack">
        <button type="button" class="btn ${saved ? 'btn-amber' : 'btn-outline'}" data-action="save" aria-pressed="${saved ? 'true' : 'false'}">${saved ? 'Saved ✓' : 'Save for later ♥'}</button>
        <button type="button" class="btn btn-outline" data-action="share">🔗 Share with friends</button>
        ${user && user.role === 'user' ? html`
          <form class="form" id="plan-form">
            <label class="visually-hidden" for="plan-select">Group plan</label>
            ${plans.length
              ? html`<div class="row"><select id="plan-select" name="plan" class="field">${plans.map((p) => html`<option value="${p.id}"${p.eventIds.includes(event.id) ? html` disabled` : ''}>${p.name}${p.eventIds.includes(event.id) ? ' (added)' : ''}</option>`)}</select>
                <button type="submit" class="btn btn-dark"${isPast(event) ? html` disabled` : ''}>Add to plan</button></div>`
              : html`<a class="btn btn-dark" href="${url('user/saved')}#new-plan">Create a group plan</a>`}
          </form>` : html`<p class="small">${user ? 'Group plans are for General user accounts.' : html`<a href="${url('login', { next: window.location.pathname + window.location.search })}">Sign in</a> to plan with friends and vote.`}</p>`}
      </div>
    </div>`;
}

function ticketList() {
  const types = event.ticketTypes || [];
  const pkgs = event.tablePackages || [];
  if (!types.length && !pkgs.length) return '';
  return html`<ul class="link-list">
    ${types.map((t) => html`<li><span><b>${t.name}</b><span class="small">${ticketsLeft(event, t.id) ? `${ticketsLeft(event, t.id)} left` : 'Sold out'}</span></span><b>${t.price ? money(t.price) : 'Free'}</b></li>`)}
    ${pkgs.map((p) => html`<li><span><b>🍽️ ${p.name}</b><span class="small">${p.guests} guests · ${packagesLeft(event, p.id) ? `${packagesLeft(event, p.id)} left` : 'Sold out'}</span></span><b>${money(p.price)}</b></li>`)}
  </ul>`;
}

function venueLine() {
  return event.venue ? html`<a href="${url('venue', { id: event.venue.id })}">${event.venueName}</a>` : event.venueName;
}

function rideLink() {
  if (!isEnabled('rideMeHome')) return '';
  const target = user && user.role === 'user' ? url('user/rides', { from: event.venueName }) : url('ride', { from: event.venueName });
  return html`
    <div class="promo-strip">
      <span>🌙 <b>Enjoy the night. We'll get you home.</b> <i>Subira mu rugo neza</i> — a verified driver drives you home in your own car.</span>
      <a class="btn btn-dark btn-sm" href="${target}">Add Ride Me Home →</a>
    </div>`;
}

async function template() {
  return html`
    <p class="crumb"><a href="${url('events')}">Events</a> › <a href="${url('events', { cat: event.category })}">${event.category}</a> › <b>${event.title}</b></p>
    <article class="detail">
      <div>${sourceBadge(event)} <span class="badge badge-cat">${event.category}</span>${isPast(event) ? html` <span class="badge badge-muted">Ended</span>` : ''}</div>
      <h1>${event.title}</h1>
      <p class="meta meta-lg">📍 ${venueLine()} · ${event.area}<br>🗓️ ${dateLabel(event)}<br>💰 ${event.priceLabel}</p>
      <p class="body-text">${event.description}</p>
      ${event.isOrganizerEvent ? html`
        ${ticketList()}
        <p class="small">Listed on Byabereyehe by ${event.organizer}. <span class="demo-tag">Demo</span> This is a demo event, not a real one.</p>`
      : html`<p class="small">Source: <a href="${event.source.url}" target="_blank" rel="noopener">View the original listing ↗</a> — confirm time and price there before going.</p>`}
      <div class="row">
        ${event.venue ? html`<a class="btn btn-outline btn-sm" href="${url('map', { venue: event.venue.id })}">🗺️ Show on map</a>
                            <a class="btn btn-outline btn-sm" href="${url('venue', { id: event.venue.id })}">📍 Venue profile</a>` : ''}
      </div>
      ${rideLink()}
    </article>
    <div class="two-col mt-2">
      <div id="booking-slot">${eventBookingPanel(event, user)}</div>
      <div id="plan-slot">${await planPanel()}</div>
    </div>`;
}

async function main() {
  if (!initPage('event')) return;
  const root = $('#event-root');
  user = currentUser();
  event = await getEvent(param('id'));
  if (!event) {
    render(root, emptyState({ title: "We couldn't find that event", text: 'It may have been removed, or the link is incomplete.', action: html`<a class="btn btn-amber" href="${url('events')}">Browse events</a>` }));
    return;
  }
  document.title = `${event.title} · ${APP.name}`;
  render(root, await template());
  bindBookingForm(root, { event, user });

  root.addEventListener('submit', async (e) => {
    if (e.target.id !== 'plan-form') return;
    e.preventDefault();
    await addEventToPlan(e.target.plan.value, event.id);
    toast('Added to your group plan');
    render($('#plan-slot'), await planPanel());
  });
  onAction(root, {
    async save() {
      const now = toggleSaved(event.id);
      render($('#plan-slot'), await planPanel());
      toast(now ? 'Saved ❤️' : 'Removed from saved');
    },
    share() {
      shareLink({ title: event.title, text: `${event.title} — ${dateLabel(event)}`, url: url('event', { id: event.id }) });
    },
  });
}

main();
