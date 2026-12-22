/**
 * Notification list for the bell panel and dashboard widgets.
 */
import { html, render, onAction } from '../core/dom.js';
import { timeAgo } from '../core/format.js';
import { listFor, markRead, markAllRead } from '../services/notifications.js';
import { emptyState } from './empty-state.js';

const ICONS = { welcome: '👋', success: '✅', warning: '⚠️', approval: '📝', finance: '💰', booking: '🎫', ride: '🚗', info: '🔔' };

export function notificationItems(items, { limit } = {}) {
  const list = limit ? items.slice(0, limit) : items;
  if (!list.length) return emptyState({ title: 'No notifications', text: "You're all caught up." });
  return html`<ul class="notif-list">
    ${list.map((n) => html`
      <li class="notif${n.read ? '' : ' unread'}">
        <button type="button" class="notif-btn" data-action="open-notification" data-id="${n.id}" data-href="${n.href}">
          <span class="notif-icon" aria-hidden="true">${ICONS[n.type] || ICONS.info}</span>
          <span class="notif-text">
            <b>${n.title}</b>
            ${n.body ? html`<span>${n.body}</span>` : ''}
            <time datetime="${n.createdAt}">${timeAgo(n.createdAt)}</time>
          </span>
          ${n.read ? '' : html`<span class="notif-dot"><span class="visually-hidden">Unread</span></span>`}
        </button>
      </li>`)}
  </ul>`;
}

/** Render a live list into `el` for `user`; re-renders when notifications change. */
export function mountNotificationList(el, user, { limit, withHeader = true } = {}) {
  const draw = () => {
    const items = listFor(user);
    const unread = items.filter((n) => !n.read).length;
    render(el, html`
      ${withHeader ? html`<div class="notif-head"><b>Notifications</b>${unread ? html`<button type="button" class="link-btn" data-action="mark-all-read">Mark all read</button>` : ''}</div>` : ''}
      ${notificationItems(items, { limit })}`);
  };
  draw();
  onAction(el, {
    'open-notification'(btn) {
      markRead(user, btn.dataset.id);
      if (btn.dataset.href) window.location.href = btn.dataset.href;
    },
    'mark-all-read'() { markAllRead(user); },
  });
  window.addEventListener('app:storage', (e) => { if (e.detail.name === 'notifications') draw(); });
}
