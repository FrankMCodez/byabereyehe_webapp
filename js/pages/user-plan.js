/**
 * Shared group plan (?id=): shortlisted events, votes per friend, invite link.
 */
import { initShell } from '../components/dashboard-shell.js';
import { APP } from '../config.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url, param } from '../core/router.js';
import { shortDate } from '../core/format.js';
import { shareLink } from '../core/share.js';
import { listEvents, isPast, dateLabel } from '../services/events.js';
import { listSavedIds } from '../services/saved.js';
import { getPlan, addEventToPlan, removeEventFromPlan, voteInPlan, tally } from '../services/plans.js';
import { emptyState } from '../components/empty-state.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

let events = [];
let user;
let planId;

async function draw() {
  const plan = await getPlan(planId);
  const root = $('#plan-root');
  if (!plan) {
    render(root, emptyState({ title: "We couldn't find that plan", text: 'It may have been deleted.', action: html`<a class="btn btn-amber" href="${url('user/saved')}">Back to Saved & groups</a>` }));
    return;
  }
  document.title = `${plan.name} · ${APP.name}`;
  $('#page-title').textContent = plan.name;
  const me = user.firstName;
  const voters = [me, ...plan.members];
  const counts = tally(plan);
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const options = plan.eventIds.map((id) => events.find((e) => e.id === id)).filter(Boolean).sort((a, b) => counts[b.id] - counts[a.id]);
  const addable = listSavedIds().filter((id) => !plan.eventIds.includes(id)).map((id) => events.find((e) => e.id === id)).filter((e) => e && !isPast(e));
  const isOwner = plan.ownerId === user.id;

  render(root, html`
    <p class="lead">${shortDate(plan.date)} · ${voters.join(', ')}</p>
    <div class="row mb-2">
      <button type="button" class="btn btn-amber btn-sm" data-action="invite">🔗 Copy invite link</button>
      <span class="small">Demo: the link opens this plan for signed-in demo users.</span>
    </div>

    <section aria-labelledby="options-title">
      <h2 id="options-title" class="section-title">Options and votes</h2>
      ${options.length ? html`<div class="stack-lg">${options.map((e) => {
        const who = voters.filter((v) => plan.votes[v] === e.id);
        return html`
          <article class="panel vote-card">
            <div class="panel-head">
              <h3><a href="${url('event', { id: e.id })}">${e.title}</a></h3>
              <span class="small">${counts[e.id]} ${counts[e.id] === 1 ? 'vote' : 'votes'}</span>
            </div>
            <p class="small">${dateLabel(e)} · ${e.venueName} · ${e.priceLabel}${isPast(e) ? ' · ended' : ''}</p>
            <meter class="vote-meter" min="0" max="${total}" value="${counts[e.id]}" aria-label="${counts[e.id]} of ${total} votes"></meter>
            <p class="small">${who.length ? `Voted: ${who.join(', ')}` : 'No votes yet'}</p>
            <div class="row">
              <button type="button" class="btn ${plan.votes[me] === e.id ? 'btn-amber' : 'btn-outline'} btn-sm" data-action="vote" data-id="${e.id}" aria-pressed="${plan.votes[me] === e.id ? 'true' : 'false'}">${plan.votes[me] === e.id ? 'Your vote ✓' : 'Vote for this'}</button>
              ${isOwner ? html`<button type="button" class="btn btn-outline btn-sm" data-action="remove" data-id="${e.id}" data-title="${e.title}">Remove option</button>` : ''}
            </div>
          </article>`;
      })}</div>` : emptyState({ title: 'No options yet', text: 'Add events from your saved list below.' })}
    </section>

    ${isOwner ? html`
      <section class="panel mt-3" aria-labelledby="add-title">
        <h2 id="add-title">Add from your saved events</h2>
        ${addable.length
          ? html`<ul class="link-list">${addable.map((e) => html`<li><span><b>${e.title}</b><span class="small">${dateLabel(e)}</span></span><button type="button" class="btn btn-outline btn-sm" data-action="add" data-id="${e.id}">Add</button></li>`)}</ul>`
          : html`<p class="small">No upcoming saved events to add. <a href="${url('events')}">Save some events ♥</a></p>`}
      </section>` : ''}`);
}

const ctx = initShell('user/plan', { crumbs: [{ label: 'Dashboard', href: url('user/dashboard') }, { label: 'Saved & groups', href: url('user/saved') }], back: url('user/saved') });
if (ctx) {
  user = ctx.user;
  planId = param('id');
  listEvents().then((e) => { events = e; draw(); });
  onAction($('#plan-root'), {
    async vote(el) { toast((await voteInPlan(planId, user.firstName, el.dataset.id)) ? 'Vote counted' : 'You already voted for this one'); draw(); },
    async add(el) { await addEventToPlan(planId, el.dataset.id); toast('Added to the plan'); draw(); },
    async remove(el) {
      if (!(await confirmAction({ title: 'Remove this option?', message: `"${el.dataset.title}" and its votes will be removed from the plan.`, confirmLabel: 'Remove', danger: true }))) return;
      await removeEventFromPlan(planId, el.dataset.id);
      toast('Option removed');
      draw();
    },
    invite() { shareLink({ title: 'Vote on our night out', text: 'Help pick where we go — vote on Byabereyehe.', url: url('user/plan', { id: planId }) }); },
  });
}
