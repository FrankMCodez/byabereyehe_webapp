/**
 * Wallet: MoMo / Airtel Money payment methods and transaction history (DEMO).
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { money } from '../core/format.js';
import { PAYMENT_PROVIDERS } from '../data/wallet.js';
import { listMethods, addMethod, setDefaultMethod, removeMethod, methodLabel, listTransactions } from '../services/wallet.js';
import { field, validateForm, rules } from '../components/form-field.js';
import { dataTable, loadingBlock } from '../components/data-table.js';
import { statusPill } from '../components/status-pill.js';
import { emptyState } from '../components/empty-state.js';
import { showTransactionReceipt } from '../components/receipt.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

let user;
let transactions = [];

function drawMethods() {
  const methods = listMethods(user.id);
  render($('#methods'), methods.length
    ? html`<ul class="link-list">${methods.map((m) => html`
      <li>
        <span><b>${methodLabel(m)}</b> ${m.isDefault ? statusPill('active', 'Default') : ''}<span class="small">${m.label}</span></span>
        <span class="row">
          ${m.isDefault ? '' : html`<button type="button" class="btn btn-outline btn-sm" data-action="make-default" data-id="${m.id}">Make default</button>`}
          <button type="button" class="btn btn-outline btn-sm" data-action="remove-method" data-id="${m.id}" data-label="${methodLabel(m)}">Remove</button>
        </span>
      </li>`)}</ul>`
    : emptyState({ title: 'No payment methods', text: 'Add MTN MoMo or Airtel Money to pay for tickets and rides.' }));
}

async function drawTransactions() {
  render($('#transactions'), loadingBlock());
  transactions = await listTransactions(user.id);
  const spent = transactions.reduce((sum, t) => sum + t.amount, 0);
  $('#spent').textContent = money(Math.max(0, spent));
  render($('#transactions'), dataTable({
    caption: 'Transactions',
    columns: [
      { label: 'Date', render: (t) => new Date(t.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) },
      { label: 'Description', key: 'description' },
      { label: 'Method', key: 'methodLabel' },
      { label: 'Amount', align: 'end', render: (t) => (t.amount < 0 ? `− ${money(-t.amount)}` : money(t.amount)) },
      { label: 'Status', render: (t) => statusPill(t.type === 'refund' ? 'resolved' : t.status, t.type === 'refund' ? 'Refunded' : 'Paid') },
      { label: 'Receipt', align: 'end', render: (t) => html`<button type="button" class="btn btn-outline btn-sm" data-action="tx-receipt" data-id="${t.id}">View</button>` },
    ],
    rows: transactions,
    empty: { title: 'No transactions yet', text: 'Ticket payments, rides and refunds appear here.' },
  }));
}

const ctx = initShell('user/wallet');
if (ctx) {
  user = ctx.user;
  render($('#add-method-fields'), html`
    ${field({ name: 'provider', label: 'Provider', type: 'radio', value: PAYMENT_PROVIDERS[0], options: PAYMENT_PROVIDERS.map((p) => ({ value: p, label: p })) })}
    ${field({ name: 'phone', label: 'Mobile number', type: 'tel', required: true, inputmode: 'tel', autocomplete: 'tel', placeholder: '078 123 4567' })}
    ${field({ name: 'label', label: 'Nickname (optional)', placeholder: 'e.g. Work phone' })}`);
  drawMethods();
  drawTransactions();

  $('#add-method').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = validateForm(e.target, { phone: [rules.required(), rules.phoneRW()] });
    if (!data) return;
    try {
      await addMethod(user.id, data);
      e.target.reset();
      toast('Payment method added');
      drawMethods();
    } catch (err) {
      toast(err.message);
    }
  });

  onAction($('#main'), {
    async 'make-default'(el) { await setDefaultMethod(user.id, el.dataset.id); toast('Default updated'); drawMethods(); },
    async 'remove-method'(el) {
      if (!(await confirmAction({ title: 'Remove this method?', message: `${el.dataset.label} will no longer be used for payments.`, confirmLabel: 'Remove', danger: true }))) return;
      await removeMethod(user.id, el.dataset.id);
      toast('Payment method removed');
      drawMethods();
    },
    'tx-receipt'(el) { const tx = transactions.find((t) => t.id === el.dataset.id); if (tx) showTransactionReceipt(tx); },
  });
}
