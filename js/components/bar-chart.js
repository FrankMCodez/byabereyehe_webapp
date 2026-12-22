/**
 * Simple horizontal bar chart built from <progress> elements (no library,
 * no inline styles). Each bar is labelled with its value for screen readers.
 *
 *   barChart({ caption: 'Sales by event', rows: [{ label, value, note }], format: money })
 */
import { html } from '../core/dom.js';
import { emptyState } from './empty-state.js';

export function barChart({ caption, rows, format = (v) => v, empty = { title: 'No figures yet' }, demo = false }) {
  if (!rows.length) return emptyState(empty);
  const max = Math.max(1, ...rows.map((r) => r.value));
  return html`
    <figure class="bar-chart">
      <figcaption>${caption}${demo ? html` <span class="demo-tag">Demo</span>` : ''}</figcaption>
      <ul>
        ${rows.map((r) => html`
          <li>
            <span class="bar-label">${r.label}${r.note ? html` <span class="small">${r.note}</span>` : ''}</span>
            <progress max="${max}" value="${r.value}" aria-label="${r.label}: ${format(r.value)}"></progress>
            <b class="bar-value">${format(r.value)}</b>
          </li>`)}
      </ul>
    </figure>`;
}
