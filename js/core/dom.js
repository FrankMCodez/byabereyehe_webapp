/**
 * DOM helpers: safe HTML templating, queries and event delegation.
 *
 * html`...` escapes every interpolated value unless it is itself the result of
 * html`...` (or raw()). Use render(el, template) to put it on the page.
 */

class SafeHTML {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** Mark a trusted string as HTML. Only use for markup written in this codebase. */
export const raw = (value) => new SafeHTML(String(value));

function toHTML(value) {
  if (value instanceof SafeHTML) return value.value;
  if (Array.isArray(value)) return value.map(toHTML).join('');
  if (value === null || value === undefined || value === false) return '';
  return escapeHTML(value);
}

export function html(strings, ...values) {
  let out = '';
  strings.forEach((str, i) => {
    out += str;
    if (i < values.length) out += toHTML(values[i]);
  });
  return new SafeHTML(out);
}

export function render(el, template) {
  if (el) el.innerHTML = toHTML(template);
}

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/**
 * Delegated click handling: elements with data-action="name" call handlers[name](el, event).
 * Works for content rendered after binding.
 */
export function onAction(root, handlers, eventType = 'click') {
  if (!root) return;
  root.addEventListener(eventType, (event) => {
    const el = event.target.closest('[data-action]');
    if (!el || !root.contains(el)) return;
    const handler = handlers[el.dataset.action];
    if (handler) handler(el, event);
  });
}
