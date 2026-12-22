/**
 * Public Saved page. Signed-in General users are sent to their Saved & groups
 * area; guests see events saved on this device and are invited to sign in to
 * plan with friends.
 */
import { initPage } from '../app.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { currentUser } from '../services/auth.js';
import { listEvents, dateLabel, isPast } from '../services/events.js';
import { listSavedIds, toggleSaved } from '../services/saved.js';
import { emptyState } from '../components/empty-state.js';
import { toast } from '../components/toast.js';

let events = [];

function draw() {
  const saved = listSavedIds().map((id) => events.find((e) => e.id === id)).filter(Boolean);
  render($('#saved-list'), saved.length
    ? html`<ul class="link-list">${saved.map((e) => html`
      <li>
        <span><a href="${url('event', { id: e.id })}">${e.title}</a><span class="small">${dateLabel(e)} · ${e.venueName}${isPast(e) ? ' · ended' : ''}</span></span>
        <button type="button" class="btn btn-outline btn-sm" data-action="unsave" data-id="${e.id}" aria-label="Remove ${e.title} from saved">Remove</button>
      </li>`)}</ul>`
    : emptyState({ title: 'Nothing saved yet', text: 'Tap ♥ on any event to save it here.', action: html`<a class="btn btn-amber" href="${url('events')}">Browse events</a>` }));
}

async function main() {
  const user = currentUser();
  if (user && user.role === 'user') { window.location.replace(url('user/saved')); return; }
  if (!initPage('saved')) return;
  events = await listEvents();
  draw();
  render($('#plan-cta'), html`
    <h2>Plan with friends</h2>
    <p class="small">Create a group plan, shortlist events and let friends vote on where to go.</p>
    ${user ? html`<p class="small">Group plans are for General user accounts — use <b>Switch role (demo)</b>.</p>`
      : html`<a class="btn btn-amber" href="${url('login', { next: url('user/saved') })}">🔑 Sign in to plan (demo)</a>`}`);
  onAction($('#main'), {
    unsave(el) { toggleSaved(el.dataset.id); toast('Removed from saved'); draw(); },
  });
}

main();
