/**
 * Saved & Plan: saved events and the group vote.
 */
import { initPage } from '../app.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { shareLink } from '../core/share.js';
import { listEvents, dateLabel, isPast } from '../services/events.js';
import { listSavedIds, toggleSaved } from '../services/saved.js';
import { getPlan, vote } from '../services/plan.js';
import { toast } from '../components/toast.js';

let events = [];
const find = (id) => events.find((e) => e.id === Number(id));

function renderSaved() {
  const saved = listSavedIds().map(find).filter(Boolean);
  render($('#saved-list'), saved.length
    ? saved.map((e) => html`
      <div class="list-row">
        <div>
          <a href="${url('event', { id: e.id })}"><b>${e.title}</b></a>
          ${isPast(e) ? html` <span class="badge badge-muted">Ended</span>` : ''}
          <div class="small">${dateLabel(e)} · ${e.venueName}</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-action="unsave" data-id="${e.id}" aria-label="Remove ${e.title} from saved">Remove</button>
      </div>`)
    : html`<p class="small">Nothing saved yet. Tap ♥ on any event. <a href="${url('events')}">Browse events →</a></p>`);
}

function renderPlan() {
  const plan = getPlan();
  $('#plan-members').textContent = `${plan.name} · ${plan.members.join(', ')}`;
  const max = Math.max(1, ...Object.values(plan.votes));
  const rows = Object.entries(plan.votes)
    .filter(([id, n]) => n > 0 && find(id))
    .sort((a, b) => b[1] - a[1]);
  render($('#plan-list'), rows.map(([id, n]) => {
    const e = find(id);
    const mine = plan.myVote === e.id;
    return html`
      <div class="mt-1">
        <div class="row" style="justify-content:space-between">
          <a href="${url('event', { id: e.id })}"><b style="font-size:14px">${e.title}</b></a>
          <span class="small">${n} vote${n === 1 ? '' : 's'}</span>
        </div>
        <div class="bar" style="margin:6px 0"><i style="width:${Math.round((n / max) * 100)}%"></i></div>
        <button type="button" class="btn ${mine ? 'btn-amber' : 'btn-outline'} btn-sm" data-action="vote" data-id="${e.id}">${mine ? 'Your vote ✓' : 'Vote'}</button>
      </div>`;
  }));
}

async function main() {
  if (!initPage('saved')) return;
  events = await listEvents();
  renderSaved();
  renderPlan();
  onAction($('#main'), {
    unsave(el) { toggleSaved(el.dataset.id); renderSaved(); toast('Removed from Saved'); },
    vote(el) { toast(vote(el.dataset.id) ? 'Vote counted' : 'You already voted for this one'); renderPlan(); },
    invite() { shareLink({ title: 'Vote on our night out', text: 'Help pick where we go — vote on BYABEREYEHE.', url: url('saved') }); },
  });
}

main();
