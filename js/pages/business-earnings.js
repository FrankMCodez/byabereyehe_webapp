/**
 * Business owner earnings: weekly chart and table (demo history plus spend
 * estimated from checked-in tables), payouts and payout method.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, $ } from '../core/dom.js';
import { money, shortDate } from '../core/format.js';
import { businessEarnings } from '../services/business.js';
import { barChart } from '../components/bar-chart.js';
import { dataTable, loadingBlock, errorBlock } from '../components/data-table.js';
import { statGrid } from '../components/stat-card.js';
import { mountPayoutPanel } from '../components/payout-panel.js';

async function main() {
  const ctx = initShell('business/earnings');
  if (!ctx) return;
  const { user } = ctx;
  render($('#page-root'), loadingBlock('Loading earnings…'));
  try {
    const weeks = await businessEarnings(user.id);
    const total = weeks.reduce((s, w) => s + w.amount, 0);
    const demo = weeks.some((w) => w.demo);
    const label = (w) => `Week of ${shortDate(w.week)}`;
    render($('#page-root'), html`
      ${statGrid([
        { label: 'Earned (all weeks)', value: money(total), icon: '💰', demo },
        { label: 'Best week', value: weeks.length ? money(Math.max(...weeks.map((w) => w.amount))) : '—', icon: '📈', demo },
        { label: 'Bookings counted', value: weeks.reduce((s, w) => s + w.bookings, 0), icon: '🍽️' },
      ])}
      <section class="panel" aria-labelledby="wk-title">
        <h2 id="wk-title">Weekly earnings</h2>
        <p class="small">Weeks marked demo are made-up history. New weeks are estimated from checked-in tables × your average spend per guest, plus ticket sales for your own events.</p>
        ${barChart({ caption: 'Earnings per week (RWF)', rows: weeks.map((w) => ({ label: label(w), note: w.demo ? '(demo)' : '', value: w.amount })), format: money, demo, empty: { title: 'No earnings yet', text: 'Check guests in and earnings appear here.' } })}
        ${weeks.length ? dataTable({
          caption: 'Weekly earnings',
          columns: [
            { label: 'Week', render: (w) => html`${label(w)}${w.demo ? html` <span class="demo-tag">Demo</span>` : ''}` },
            { label: 'Bookings', align: 'end', key: 'bookings' },
            { label: 'Earnings', align: 'end', render: (w) => html`<b>${money(w.amount)}</b>` },
          ],
          rows: [...weeks].reverse(),
        }) : ''}
      </section>
      <div id="payouts"></div>`);
    mountPayoutPanel($('#payouts'), user, { earned: total });
  } catch (err) {
    console.error(err);
    render($('#page-root'), errorBlock("Couldn't load your earnings."));
  }
}

main();
