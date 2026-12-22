/** Friendly empty / not-found block. `action` is optional html`` markup. */
import { html } from '../core/dom.js';

export function emptyState({ title, text = '', action = '' }) {
  return html`
    <div class="empty-state">
      <b style="font-size:17px">${title}</b>
      ${text ? html`<p>${text}</p>` : ''}
      ${action}
    </div>`;
}
