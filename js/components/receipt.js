/**
 * Receipts for paid bookings and wallet transactions (DEMO — no money moved).
 */
import { html } from '../core/dom.js';
import { money } from '../core/format.js';
import { openModal } from './modal.js';

function rows(items) {
  return html`<dl class="receipt-lines">${items.filter(Boolean).map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`;
}

export function showBookingReceipt(b) {
  return openModal({
    title: 'Receipt',
    body: html`
      <div class="receipt">
        <p class="receipt-brand">BYABEREYEHE <span class="demo-tag">Demo receipt</span></p>
        ${rows([
          ['Reference', b.reference],
          ['Date', new Date(b.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })],
          ['Item', b.title],
          b.kind === 'ticket' && b.known ? [`${b.quantity} × ticket`, money(b.subtotal)] : null,
          b.fee ? ['Service fee', money(b.fee)] : null,
          ['Total', b.known ? (b.total ? money(b.total) : 'Free') : 'Price set by the venue'],
          b.methodLabel ? ['Paid with', b.methodLabel] : null,
          ['Status', b.status],
        ])}
        <p class="small">No money was taken — this is a demo receipt.</p>
      </div>`,
    actions: [{ label: 'Close', value: 'close', variant: 'btn-outline' }, { label: 'Print', value: 'print' }],
  }).then((v) => { if (v === 'print') window.print(); });
}

export function showTransactionReceipt(tx) {
  return openModal({
    title: 'Transaction',
    body: html`
      <div class="receipt">
        <p class="receipt-brand">BYABEREYEHE <span class="demo-tag">Demo</span></p>
        ${rows([
          ['Reference', tx.reference],
          ['Date', new Date(tx.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })],
          ['Description', tx.description],
          ['Amount', money(Math.abs(tx.amount))],
          ['Type', tx.type === 'refund' ? 'Refund' : tx.type === 'ride' ? 'Ride' : 'Payment'],
          ['Method', tx.methodLabel],
          ['Status', tx.status],
        ])}
      </div>`,
    actions: [{ label: 'Close', value: 'close', variant: 'btn-outline' }],
  });
}
