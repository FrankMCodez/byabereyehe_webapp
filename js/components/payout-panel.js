/**
 * Payouts block shared by organizers and business owners: available balance,
 * payout method (from Settings), a request form and the payout history.
 *
 *   mountPayoutPanel(el, user, { earned, demo })   // earned = total earnings in RWF
 */
import { html, render, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { money } from '../core/format.js';
import { getSettings } from '../services/settings.js';
import { listPayouts, requestPayout, paidOutTotal } from '../services/payouts.js';
import { field, validateForm, rules } from './form-field.js';
import { dataTable } from './data-table.js';
import { statusPill } from './status-pill.js';
import { toast } from './toast.js';

const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export async function mountPayoutPanel(el, user, { earned }) {
  const draw = async () => {
    const method = getSettings(user.id).payout || {};
    const paid = await paidOutTotal(user.id);
    const available = Math.max(0, earned - paid);
    const payouts = await listPayouts({ userId: user.id });
    render(el, html`
      <div class="dash-cols">
        <section class="panel" aria-labelledby="po-title">
          <h2 id="po-title">Request a payout</h2>
          <p class="big-number">${money(available)}</p>
          <p class="small">Available: earnings ${money(earned)} minus payouts ${money(paid)}.</p>
          ${method.method
            ? html`<p>Paid to <b>${method.method}</b> · ${method.number}${method.accountName ? ` (${method.accountName})` : ''} <a href="${url(`${user.role}/settings`)}#payout">Change</a></p>
              <form class="form" id="payout-form" novalidate>
                ${field({ name: 'amount', label: 'Amount (RWF)', type: 'number', value: available || '', min: 1000, step: 100, required: true, inputmode: 'numeric' })}
                <button class="btn btn-amber" type="submit"${available ? '' : html` disabled`}>Request payout (demo)</button>
              </form>`
            : html`<p class="notice">Add a payout method before requesting a payout. <a href="${url(`${user.role}/settings`)}#payout">Set it up in Settings</a>.</p>`}
        </section>
        <section class="panel" aria-labelledby="ph-title">
          <h2 id="ph-title">Payout history</h2>
          ${dataTable({
            caption: 'Payout history',
            columns: [
              { label: 'Requested', render: (p) => day(p.createdAt) },
              { label: 'Amount', align: 'end', render: (p) => money(p.amount) },
              { label: 'Method', key: 'method' },
              { label: 'Status', render: (p) => html`${statusPill(p.status)}${p.demo ? html` <span class="demo-tag">Demo</span>` : ''}` },
            ],
            rows: payouts,
            empty: { title: 'No payouts yet', text: 'Requests you make appear here.' },
          })}
        </section>
      </div>`);
    const form = $('#payout-form', el);
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = validateForm(form, { amount: [rules.required(), rules.min(1000, 'The minimum payout is RWF 1,000.'), (v) => (Number(v) > available ? `You can request up to ${money(available)}.` : '')] });
      if (!data) return;
      try {
        await requestPayout(user, { amount: data.amount, method: method.method, available });
        toast('Payout requested — the finance team will send it (demo)');
        draw();
      } catch (err) { toast(err.message); }
    });
  };
  await draw();
}
