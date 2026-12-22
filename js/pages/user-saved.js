/**
 * Saved & groups: saved events and venues, and the user's group plans.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { shortDate, plural, todayISO } from '../core/format.js';
import { listEvents, isPast, dateLabel } from '../services/events.js';
import { listVenues } from '../services/venues.js';
import { listSavedIds, toggleSaved, listSavedVenueIds, toggleSavedVenue } from '../services/saved.js';
import { listPlans, createPlan, deletePlan, tally } from '../services/plans.js';
import { field, validateForm, rules } from '../components/form-field.js';
import { emptyState } from '../components/empty-state.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

let events = [];
let venues = [];
let user;

function savedEventsHTML() {
  const saved = listSavedIds().map((id) => events.find((e) => e.id === id)).filter(Boolean);
  if (!saved.length) return emptyState({ title: 'No saved events', text: 'Tap ♥ on any event to save it here.', action: html`<a class="btn btn-amber btn-sm" href="${url('events')}">Browse events</a>` });
  return html`<ul class="link-list">${saved.map((e) => html`
    <li>
      <span><a href="${url('event', { id: e.id })}">${e.title}</a><span class="small">${dateLabel(e)} · ${e.venueName}${isPast(e) ? ' · ended' : ''}</span></span>
      <button type="button" class="btn btn-outline btn-sm" data-action="unsave-event" data-id="${e.id}" aria-label="Remove ${e.title} from saved">Remove</button>
    </li>`)}</ul>`;
}

function savedVenuesHTML() {
  const saved = listSavedVenueIds().map((id) => venues.find((v) => v.id === id)).filter(Boolean);
  if (!saved.length) return emptyState({ title: 'No saved venues', text: 'Tap "Save venue" on a venue page.', action: html`<a class="btn btn-outline btn-sm" href="${url('venues')}">Browse venues</a>` });
  return html`<ul class="link-list">${saved.map((v) => html`
    <li>
      <span><a href="${url('venue', { id: v.id })}">${v.name}</a><span class="small">${v.category} · ${v.area}</span></span>
      <button type="button" class="btn btn-outline btn-sm" data-action="unsave-venue" data-id="${v.id}" aria-label="Remove ${v.name} from saved">Remove</button>
    </li>`)}</ul>`;
}

async function plansHTML() {
  const plans = await listPlans(user.id);
  if (!plans.length) return emptyState({ title: 'No group plans yet', text: 'Create a plan, shortlist events and let friends vote.' });
  return html`<div class="plan-grid">${plans.map((p) => {
    const counts = tally(p);
    const leader = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    const leaderEvent = leader && leader[1] ? events.find((e) => e.id === Number(leader[0])) : null;
    return html`
      <article class="panel plan-card">
        <h3><a href="${url('user/plan', { id: p.id })}">${p.name}</a></h3>
        <p class="small">${shortDate(p.date)}${p.date < todayISO() ? ' · past' : ''} · you + ${plural(p.members.length, 'friend')} · ${plural(p.eventIds.length, 'option')}</p>
        <p class="small">${leaderEvent ? html`Leading: <b class="text-strong">${leaderEvent.title}</b> (${leader[1]} ${leader[1] === 1 ? 'vote' : 'votes'})` : 'No votes yet'}</p>
        <div class="row">
          <a class="btn btn-amber btn-sm" href="${url('user/plan', { id: p.id })}">Open plan</a>
          <button type="button" class="btn btn-outline btn-sm" data-action="delete-plan" data-id="${p.id}" data-name="${p.name}">Delete</button>
        </div>
      </article>`;
  })}</div>`;
}

async function draw() {
  render($('#saved-events'), savedEventsHTML());
  render($('#saved-venues'), savedVenuesHTML());
  render($('#plans'), await plansHTML());
}

const ctx = initShell('user/saved');
if (ctx) {
  user = ctx.user;
  render($('#new-plan-fields'), html`
    ${field({ name: 'name', label: 'Plan name', required: true, placeholder: 'e.g. Friday night out' })}
    ${field({ name: 'date', label: 'Date', type: 'date', value: todayISO(), min: todayISO(), required: true })}
    ${field({ name: 'members', label: 'Friends (comma separated)', placeholder: 'e.g. Isabelle, Kevin', hint: 'Demo: friends are names only — invite links open for signed-in demo users.' })}`);
  Promise.all([listEvents(), listVenues()]).then(([e, v]) => { events = e; venues = v; draw(); });

  $('#new-plan').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = validateForm(e.target, { name: [rules.required('Give your plan a name.'), rules.minLength(3)], date: [rules.required(), (v) => (v < todayISO() ? 'Choose today or later.' : '')] });
    if (!data) return;
    const plan = await createPlan(user, data);
    toast('Plan created');
    window.location.href = url('user/plan', { id: plan.id });
  });

  onAction($('#main'), {
    'unsave-event'(el) { toggleSaved(el.dataset.id); toast('Removed from saved'); draw(); },
    'unsave-venue'(el) { toggleSavedVenue(el.dataset.id); toast('Venue removed'); draw(); },
    async 'delete-plan'(el) {
      if (!(await confirmAction({ title: 'Delete this plan?', message: `"${el.dataset.name}" and its votes will be deleted.`, confirmLabel: 'Delete plan', danger: true }))) return;
      await deletePlan(el.dataset.id);
      toast('Plan deleted');
      draw();
    },
  });
}
