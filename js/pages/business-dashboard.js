/**
 * Business owner dashboard: venues, today's bookings, tonight's occupancy,
 * estimated revenue, rating, and requests that need a decision.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { money, todayISO } from '../core/format.js';
import { ROLES } from '../core/access.js';
import { listOwnedVenues } from '../services/venues.js';
import { listBookings, STATUS_LABELS } from '../services/bookings.js';
import { listHostedEvents } from '../services/events.js';
import { listReviewsForOwner, averageRating, businessEarnings, weekStart } from '../services/business.js';
import { verificationStatus } from '../services/verification.js';
import { statGrid } from '../components/stat-card.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { loadingBlock, errorBlock } from '../components/data-table.js';
import { starsText } from '../components/stars.js';
import { mountNotificationList } from '../components/notification-list.js';

async function draw(user) {
  const root = $('#dash-root');
  render(root, loadingBlock('Loading your venues…'));
  try {
    const today = todayISO();
    const venues = await listOwnedVenues(user.id);
    const ids = venues.map((v) => v.id);
    const bookings = await listBookings({ venueIds: ids });
    const tables = bookings.filter((b) => b.kind === 'table');
    const todays = tables.filter((b) => b.date === today && ['requested', 'confirmed', 'checked-in'].includes(b.status));
    const requests = tables.filter((b) => b.status === 'requested' && b.date >= today);
    const guestsTonight = todays.filter((b) => b.status !== 'requested').reduce((s, b) => s + (b.partySize || 0), 0);
    const capacity = venues.filter((v) => v.status === 'live').reduce((s, v) => s + (Number(v.capacity) || 0), 0);
    const hosted = (await Promise.all(ids.map((id) => listHostedEvents(id)))).flat().filter((e) => e.hostStatus === 'requested');
    const reviews = await listReviewsForOwner(user.id);
    const unanswered = reviews.filter((r) => !r.reply);
    const rating = averageRating(reviews);
    const weeks = await businessEarnings(user.id);
    const thisWeek = weeks.find((w) => w.week === weekStart(today));
    const lastWeek = weeks.filter((w) => w.week < weekStart(today)).pop();
    const verification = await verificationStatus(user);

    render(root, html`
      <p class="lead">${ROLES.business.icon} ${user.businessName || ROLES.business.label} · ${verification.state === 'verified' ? statusPill('verified') : statusPill('unverified', 'Not verified yet')}</p>
      <div class="quick-grid">
        <a class="quick-tile" href="${url('business/bookings')}"><span aria-hidden="true">🍽️</span>Table requests</a>
        <a class="quick-tile" href="${url('business/bookings', { view: 'today' })}"><span aria-hidden="true">✅</span>Check guests in</a>
        <a class="quick-tile" href="${url('business/offers')}"><span aria-hidden="true">🎉</span>New offer</a>
        <a class="quick-tile" href="${url('business/venues')}"><span aria-hidden="true">🏢</span>Edit venue</a>
      </div>

      ${statGrid([
        { label: "Today's bookings", value: todays.length, icon: '📅', hint: `${requests.length} waiting for you` },
        { label: 'Occupancy tonight', value: capacity ? `${Math.round((guestsTonight / capacity) * 100)}%` : '—', icon: '👥', hint: `${guestsTonight} of ${capacity} guests booked` },
        { label: 'Revenue this week', value: money(thisWeek ? thisWeek.amount : 0), icon: '💰', hint: lastWeek ? `Last week ${money(lastWeek.amount)}${lastWeek.demo ? ' (demo)' : ''}` : 'Estimated', demo: !!(lastWeek && lastWeek.demo) },
        { label: 'Rating', value: rating ? html`${rating} ${starsText(rating)}` : '—', icon: '⭐', hint: `${reviews.length} reviews`, demo: reviews.some((r) => r.demo) },
      ])}

      <div class="dash-cols">
        <section class="panel" aria-labelledby="req-title">
          <div class="panel-head"><h2 id="req-title">Needs your decision</h2><a href="${url('business/bookings')}">All bookings →</a></div>
          ${requests.length || hosted.length || unanswered.length ? html`<ul class="link-list">
            ${requests.slice(0, 4).map((b) => html`<li><span><b>${b.userName} · table for ${b.partySize}</b><span class="small">${b.date} ${b.time || ''} · ${b.place}</span></span><a class="btn btn-amber btn-sm" href="${url('business/bookings', { view: 'requests' })}">Respond</a></li>`)}
            ${hosted.map((e) => html`<li><span><b>Host “${e.title}”?</b><span class="small">${e.organizer} · ${e.date}</span></span><a class="btn btn-outline btn-sm" href="${url('business/offers')}#hosting">Decide</a></li>`)}
            ${unanswered.length ? html`<li><span><b>${unanswered.length} review${unanswered.length > 1 ? 's' : ''} without a reply</b><span class="small">Replies show under the review on your page.</span></span><a class="btn btn-outline btn-sm" href="${url('business/reviews')}">Reply</a></li>` : ''}
          </ul>` : emptyState({ title: 'Nothing waiting', text: 'New table requests and hosting requests appear here.' })}
        </section>
        <section class="panel" aria-labelledby="today-title">
          <div class="panel-head"><h2 id="today-title">Today</h2><a href="${url('business/bookings', { view: 'today' })}">Check-in list →</a></div>
          ${todays.length ? html`<ul class="link-list">${todays.map((b) => html`<li><span><b>${b.time || ''} · ${b.userName}</b><span class="small">Table for ${b.partySize} · ${b.place}</span></span>${statusPill(b.status, STATUS_LABELS[b.status])}</li>`)}</ul>`
            : emptyState({ title: 'No bookings today', text: 'Confirmed tables for today show here.' })}
        </section>
      </div>

      <div class="dash-cols">
        <section class="panel" aria-labelledby="venues-title">
          <div class="panel-head"><h2 id="venues-title">My venues</h2><a href="${url('business/venues')}">Manage →</a></div>
          ${venues.length ? html`<ul class="link-list">${venues.map((v) => html`<li><span><b>${v.name}</b><span class="small">${v.area} · capacity ${v.capacity || '—'}${v.demo ? ' · demo venue' : ''}</span></span>${statusPill(v.status === 'pending' ? 'pending' : v.status, v.status === 'pending' ? 'In review' : '')}</li>`)}</ul>`
            : emptyState({ title: 'No venues yet', action: html`<a class="btn btn-amber btn-sm" href="${url('business/venues')}#add-venue">Add a venue</a>` })}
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

const ctx = initShell('business/dashboard');
if (ctx) {
  $('#page-title').textContent = `Muraho, ${ctx.user.firstName}!`;
  draw(ctx.user);
  onAction($('#dash-root'), { retry: () => draw(ctx.user) });
}
