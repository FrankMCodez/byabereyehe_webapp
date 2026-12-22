/**
 * Event organizer dashboard: events by status, ticket sales, net sales,
 * attendees today, alerts that need action, and notifications.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { money, todayISO } from '../core/format.js';
import { ROLES } from '../core/access.js';
import { listOrganizerEvents, dateLabel, byDate } from '../services/events.js';
import { eventStats } from '../services/organizer.js';
import { verificationStatus } from '../services/verification.js';
import { statGrid } from '../components/stat-card.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { loadingBlock, errorBlock } from '../components/data-table.js';
import { mountNotificationList } from '../components/notification-list.js';

const STATUS_LABEL = { draft: 'Draft', pending: 'Waiting for review', live: 'Live', past: 'Past', rejected: 'Rejected', cancelled: 'Cancelled' };

function alerts(rows, verification) {
  const out = [];
  if (verification.state === 'none') out.push(html`<li><span><b>Verify your account</b><span class="small">Verified organizers get a badge on their listings.</span></span><a class="btn btn-outline btn-sm" href="${url('organizer/settings')}#verification">Verify</a></li>`);
  if (verification.state === 'rejected') out.push(html`<li><span><b>Verification not approved</b><span class="small">${verification.reason}</span></span><a class="btn btn-outline btn-sm" href="${url('organizer/settings')}#verification">Try again</a></li>`);
  rows.forEach(({ e, s }) => {
    if (e.status === 'rejected') out.push(html`<li><span><b>${e.title} was not approved</b><span class="small">Reason: ${e.reason}</span></span><a class="btn btn-outline btn-sm" href="${url('organizer/event-edit', { id: e.id })}">Fix &amp; resubmit</a></li>`);
    if (e.hostStatus === 'declined' && e.status !== 'cancelled') out.push(html`<li><span><b>${e.venueName} declined hosting ${e.title}</b><span class="small">${e.hostReason}</span></span><a class="btn btn-outline btn-sm" href="${url('organizer/event-edit', { id: e.id })}">Change venue</a></li>`);
    if (s.status === 'live' && s.capacity && s.capacity - s.sold <= Math.max(5, s.capacity * 0.1)) out.push(html`<li><span><b>${e.title} is nearly sold out</b><span class="small">${s.capacity - s.sold} of ${s.capacity} tickets left.</span></span><a class="btn btn-outline btn-sm" href="${url('organizer/event-edit', { id: e.id })}">Add tickets</a></li>`);
    if (e.status === 'draft') out.push(html`<li><span><b>${e.title} is still a draft</b><span class="small">Submit it so the team can review it.</span></span><a class="btn btn-outline btn-sm" href="${url('organizer/event-edit', { id: e.id })}">Open</a></li>`);
  });
  return out;
}

async function draw(user) {
  const root = $('#dash-root');
  render(root, loadingBlock('Loading your events…'));
  try {
    const events = (await listOrganizerEvents(user.id)).sort(byDate);
    const rows = await Promise.all(events.map(async (e) => ({ e, s: await eventStats(e) })));
    const verification = await verificationStatus(user);
    const count = (st) => rows.filter((r) => r.s.status === st).length;
    const sold = rows.reduce((t, r) => t + r.s.sold, 0);
    const net = rows.reduce((t, r) => t + r.s.net, 0);
    const anyDemo = rows.some((r) => r.s.demo);
    const today = rows.filter((r) => r.e.date <= todayISO() && r.e.endDate >= todayISO() && r.e.status === 'live');
    const upcoming = rows.filter((r) => ['live', 'pending'].includes(r.s.status)).slice(0, 4);
    const todo = alerts(rows, verification);

    render(root, html`
      <p class="lead">${ROLES.organizer.icon} ${user.organization || ROLES.organizer.label} · ${verification.state === 'verified' ? statusPill('verified') : verification.state === 'pending' ? statusPill('pending', 'Verification in review') : statusPill('unverified', 'Not verified yet')}</p>
      <div class="quick-grid">
        <a class="quick-tile" href="${url('organizer/event-edit')}"><span aria-hidden="true">➕</span>Create event</a>
        <a class="quick-tile" href="${url('organizer/attendees')}"><span aria-hidden="true">📷</span>Check in guests</a>
        <a class="quick-tile" href="${url('organizer/promotion')}"><span aria-hidden="true">📣</span>Promote</a>
        <a class="quick-tile" href="${url('organizer/earnings')}"><span aria-hidden="true">💰</span>Payouts</a>
      </div>

      ${statGrid([
        { label: 'Live events', value: count('live'), icon: '🟢' },
        { label: 'Waiting for review', value: count('pending'), icon: '📝' },
        { label: 'Tickets sold', value: sold.toLocaleString('en-US'), icon: '🎫', hint: anyDemo ? 'Includes demo sales' : '' },
        { label: 'Net sales', value: money(net), icon: '💰', hint: 'After discounts; fees go to Byabereyehe', demo: anyDemo },
      ])}

      <div class="dash-cols">
        <section class="panel" aria-labelledby="ev-title">
          <div class="panel-head"><h2 id="ev-title">My events</h2><a href="${url('organizer/events')}">All events →</a></div>
          <p class="small">${['draft', 'pending', 'live', 'past'].map((st) => `${count(st)} ${STATUS_LABEL[st].toLowerCase()}`).join(' · ')}</p>
          ${upcoming.length ? html`<ul class="link-list">${upcoming.map(({ e, s }) => html`
            <li><span><a href="${url('organizer/event-edit', { id: e.id })}"><b>${e.title}</b></a><span class="small">${dateLabel(e)} · ${e.venueName}</span>
              ${s.capacity ? html`<progress class="eta-progress" max="${s.capacity}" value="${s.sold}" aria-label="${s.sold} of ${s.capacity} tickets sold"></progress><span class="small">${s.sold} / ${s.capacity} sold</span>` : ''}</span>
              ${statusPill(s.status, STATUS_LABEL[s.status])}</li>`)}</ul>`
            : emptyState({ title: 'No upcoming events', text: 'Create your first event and submit it for review.', action: html`<a class="btn btn-amber btn-sm" href="${url('organizer/event-edit')}">Create event</a>` })}
        </section>
        <section class="panel" aria-labelledby="alerts-title">
          <h2 id="alerts-title">Needs your attention</h2>
          ${todo.length ? html`<ul class="link-list">${todo}</ul>` : emptyState({ title: 'All clear', text: 'Nothing needs action right now.' })}
        </section>
      </div>

      <div class="dash-cols">
        <section class="panel" aria-labelledby="today-title">
          <h2 id="today-title">Attendees today</h2>
          ${today.length ? html`<ul class="link-list">${today.map(({ e, s }) => html`
            <li><span><b>${e.title}</b><span class="small">${s.checkedIn} of ${s.expected} guests checked in</span></span>
              <a class="btn btn-amber btn-sm" href="${url('organizer/attendees', { event: e.id })}">Check in</a></li>`)}</ul>`
            : emptyState({ title: 'No events today', text: 'On event days, check-in progress shows here.' })}
        </section>
        <section class="panel" aria-labelledby="notif-title">
          <h2 id="notif-title" class="visually-hidden">Notifications</h2>
          <div id="dash-notifications"></div>
        </section>
      </div>`);
    mountNotificationList($('#dash-notifications'), user, { limit: 5 });
  } catch (err) {
    console.error(err);
    render(root, errorBlock("Couldn't load your dashboard."));
  }
}

const ctx = initShell('organizer/dashboard');
if (ctx) {
  $('#page-title').textContent = `Muraho, ${ctx.user.firstName}!`;
  draw(ctx.user);
  onAction($('#dash-root'), { retry: () => draw(ctx.user) });
}
