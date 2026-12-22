/** Dashboard number tiles. `demo: true` adds a "Demo" tag for seeded figures. */
import { html } from '../core/dom.js';

export function statCard({ label, value, hint = '', icon = '', tone = '', demo = false }) {
  return html`
    <div class="stat-card${tone ? ` tone-${tone}` : ''}">
      <div class="stat-top">
        ${icon ? html`<span class="stat-icon" aria-hidden="true">${icon}</span>` : ''}
        <span class="stat-label">${label}</span>
        ${demo ? html`<span class="demo-tag">Demo</span>` : ''}
      </div>
      <b class="stat-value">${value}</b>
      ${hint ? html`<span class="stat-hint">${hint}</span>` : ''}
    </div>`;
}

export function statGrid(cards) {
  return html`<div class="stat-grid">${cards.map(statCard)}</div>`;
}
