/**
 * Event card used on Home, Events and Venue pages, plus its shared actions
 * (save, share). Call bindEventCardActions(container, events) once per container.
 */
import { html, onAction } from '../core/dom.js';
import { url } from '../core/router.js';
import { shareLink } from '../core/share.js';
import { isSaved, toggleSaved } from '../services/saved.js';
import { dateLabel, isPast } from '../services/events.js';
import { sourceBadge } from './source-badge.js';
import { toast } from './toast.js';

export function eventCard(event, { showVenue = true } = {}) {
  const saved = isSaved(event.id);
  const past = isPast(event);
  const href = url('event', { id: event.id });
  return html`
    <article class="card${past ? ' is-past' : ''}">
      <div class="card-top">
        ${sourceBadge(event)} <span class="badge badge-cat">${event.category}</span>
        ${past ? html`<span class="badge badge-muted">Ended</span>` : ''}
        <h3><a href="${href}">${event.title}</a></h3>
        <div class="meta">
          ${showVenue ? html`📍 ${event.venueName} · ${event.area}<br>` : ''}🗓️ ${dateLabel(event)}
        </div>
        <div class="price">${event.priceLabel}</div>
      </div>
      <div class="card-actions">
        <a class="btn btn-amber btn-sm" href="${href}">${past ? 'View details' : 'View & book'}</a>
        <button class="icon-btn" type="button" data-action="share-event" data-id="${event.id}" aria-label="Share ${event.title}">🔗</button>
        <button class="icon-btn" type="button" data-action="toggle-save" data-id="${event.id}" aria-pressed="${saved ? 'true' : 'false'}" aria-label="Save ${event.title}">♥</button>
      </div>
    </article>`;
}

export function bindEventCardActions(container, getEvents) {
  onAction(container, {
    'toggle-save'(el) {
      const nowSaved = toggleSaved(el.dataset.id);
      container.querySelectorAll(`[data-action="toggle-save"][data-id="${el.dataset.id}"]`)
        .forEach((b) => b.setAttribute('aria-pressed', nowSaved ? 'true' : 'false'));
      toast(nowSaved ? 'Saved — find it in Saved & Plan ❤️' : 'Removed from Saved');
    },
    'share-event'(el) {
      const event = getEvents().find((e) => e.id === Number(el.dataset.id));
      if (event) shareLink({ title: event.title, text: `${event.title} — ${dateLabel(event)}`, url: url('event', { id: event.id }) });
    },
  });
}
