/**
 * Responsive data table: a normal table on wide screens, stacked cards on
 * phones (each cell labelled via data-label). Empty lists use empty-state.
 *
 *   dataTable({
 *     caption: 'Bookings',
 *     columns: [{ key: 'ref', label: 'Reference' }, { label: 'Status', render: (r) => statusPill(r.status) }],
 *     rows, empty: { title: 'No bookings yet' },
 *   })
 */
import { html } from '../core/dom.js';
import { emptyState } from './empty-state.js';

export function dataTable({ columns, rows, caption = '', empty = { title: 'Nothing here yet' } }) {
  if (!rows || !rows.length) return emptyState(empty);
  return html`
    <div class="table-wrap">
      <table class="data-table">
        ${caption ? html`<caption class="visually-hidden">${caption}</caption>` : ''}
        <thead><tr>${columns.map((c) => html`<th scope="col"${c.align ? html` class="align-${c.align}"` : ''}>${c.label}</th>`)}</tr></thead>
        <tbody>
          ${rows.map((row) => html`<tr>${columns.map((c) => html`<td data-label="${c.label}"${c.align ? html` class="align-${c.align}"` : ''}>${c.render ? c.render(row) : row[c.key]}</td>`)}</tr>`)}
        </tbody>
      </table>
    </div>`;
}

/** Placeholder rows while data loads. */
export function loadingBlock(label = 'Loading…') {
  return html`<div class="loading-block" role="status"><span class="spinner" aria-hidden="true"></span>${label}</div>`;
}

/** Error block with a retry button (bind data-action="retry"). */
export function errorBlock(message = 'Something went wrong loading this.') {
  return html`<div class="error-block" role="alert"><b>⚠️ ${message}</b><button type="button" class="btn btn-outline btn-sm" data-action="retry">Try again</button></div>`;
}
