/**
 * Starter dashboard used by every role until its own dashboard is built in
 * later steps: greeting, quick actions, notifications and what's coming.
 * Roles can pass `extra(user)` to add widgets (business KPIs, admin queue…).
 */
import { initShell } from '../../components/dashboard-shell.js';
import { html, render, $ } from '../../core/dom.js';
import { ROUTES, ROLE_NAV, url } from '../../core/router.js';
import { ROLES } from '../../core/access.js';
import { statusPill } from '../../components/status-pill.js';
import { mountNotificationList } from '../../components/notification-list.js';

const COMING = {
  user: { step: 2, items: ['Saved events & group plans', 'Bookings with receipts', 'Ride Me Home trips and history', 'Wallet (MoMo / Airtel)', 'Interests, home area and emergency contact settings'] },
  business: { step: 3, items: ['Venue profile, tables and capacity', 'Table reservations: accept, check in, no-shows', 'Offers and hosted events', 'Reviews and replies', 'Earnings, payouts and staff'] },
  organizer: { step: 3, items: ['Create events and submit them for approval', 'Ticket types and table packages', 'Attendees and QR check-in', 'Promotion and discount codes', 'Earnings and payouts'] },
  driver: { step: 4, items: ['Go online / offline', 'Trip requests with countdown', 'Active trip: checklist, SOS, end trip, rating', 'Earnings and payouts', 'ID, licence and insurance documents'] },
  provider: { step: 4, items: ['Cars and availability', 'Private-cab bookings: assign car and driver', 'Drivers and their documents', 'Earnings by car and driver'] },
  admin: { step: 5, items: ['Approvals queue with reasons', 'Content moderation', 'Users and roles', 'Bookings, rides and SOS oversight', 'Support inbox'] },
  superadmin: { step: 6, items: ['Permission matrix editor', 'Finances: commissions, payouts, refunds', 'System settings and feature flags', 'Audit log'] },
};

export function renderRoleHome(role, { extra } = {}) {
  const ctx = initShell(`${role}/dashboard`);
  if (!ctx) return;
  const { user } = ctx;
  const coming = COMING[role];

  $('#page-title').textContent = `Muraho, ${user.firstName}!`;
  render($('#dash-root'), html`
    <p class="lead">${ROLES[role].icon} ${ROLES[role].label} · ${user.verified ? statusPill('verified') : statusPill('unverified', 'Not verified yet')}</p>

    <section aria-labelledby="quick-title">
      <h2 id="quick-title" class="section-title">Quick actions</h2>
      <div class="quick-grid">
        ${ROLE_NAV[role].filter((n) => n !== `${role}/dashboard`).map((n) => html`
          <a class="quick-tile" href="${url(n)}"><span aria-hidden="true">${ROUTES[n].icon}</span>${ROUTES[n].title}</a>`)}
      </div>
    </section>

    <div id="dash-extra"></div>

    <div class="dash-cols">
      <section class="panel" aria-labelledby="notif-title">
        <h2 id="notif-title" class="visually-hidden">Notifications</h2>
        <div id="dash-notifications"></div>
      </section>
      <section class="panel" aria-labelledby="coming-title">
        <h2 id="coming-title">Coming in step ${coming.step}</h2>
        <p class="small">Your ${ROLES[role].short.toLowerCase()} tools are being built. Here's what this area will hold:</p>
        <ul class="tick-list">${coming.items.map((i) => html`<li>${i}</li>`)}</ul>
      </section>
    </div>`);
  mountNotificationList($('#dash-notifications'), user, { limit: 5 });
  if (extra) extra(user, $('#dash-extra'));
}
