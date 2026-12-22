/**
 * Organizer earnings: sales by event (chart + table) and payouts.
 * Net = ticket price minus discounts; the service fee is Byabereyehe's.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, $ } from '../core/dom.js';
import { money } from '../core/format.js';
import { listOrganizerEvents, byDate, dateLabel } from '../services/events.js';
import { eventStats } from '../services/organizer.js';
import { barChart } from '../components/bar-chart.js';
import { dataTable, loadingBlock, errorBlock } from '../components/data-table.js';
import { statGrid } from '../components/stat-card.js';
import { mountPayoutPanel } from '../components/payout-panel.js';

async function main() {
  const ctx = initShell('organizer/earnings');
  if (!ctx) return;
  const { user } = ctx;
  render($('#page-root'), loadingBlock('Loading your sales…'));
  try {
    const events = (await listOrganizerEvents(user.id)).sort(byDate);
    const rows = (await Promise.all(events.map(async (e) => ({ e, s: await eventStats(e) })))).filter((r) => r.s.sold || r.s.gross);
    const total = (k) => rows.reduce((t, r) => t + r.s[k], 0);
    const demo = rows.some((r) => r.s.demo);
    render($('#page-root'), html`
      ${statGrid([
        { label: 'Ticket sales', value: money(total('gross')), icon: '🎫', demo },
        { label: 'Discounts given', value: money(total('discounts')), icon: '🏷️' },
        { label: 'Your earnings', value: money(total('net')), icon: '💰', hint: 'Sales minus discounts', demo },
      ])}
      <section class="panel" aria-labelledby="by-title">
        <h2 id="by-title">Sales by event</h2>
        ${barChart({ caption: 'Earnings per event (RWF)', rows: rows.map(({ e, s }) => ({ label: e.title, note: s.demo ? '(demo figures)' : '', value: s.net })), format: money, demo, empty: { title: 'No sales yet', text: 'Earnings show here after your first ticket sale.' } })}
        ${rows.length ? dataTable({
          caption: 'Sales by event',
          columns: [
            { label: 'Event', render: ({ e }) => html`<b>${e.title}</b><span class="small"> · ${dateLabel(e)}</span>` },
            { label: 'Tickets', align: 'end', render: ({ s }) => s.sold },
            { label: 'Sales', align: 'end', render: ({ s }) => money(s.gross) },
            { label: 'Discounts', align: 'end', render: ({ s }) => money(s.discounts) },
            { label: 'Earnings', align: 'end', render: ({ s }) => html`<b>${money(s.net)}</b>` },
          ],
          rows,
        }) : ''}
      </section>
      <div id="payouts"></div>`);
    mountPayoutPanel($('#payouts'), user, { earned: total('net') });
  } catch (err) {
    console.error(err);
    render($('#page-root'), errorBlock("Couldn't load your earnings."));
  }
}

main();
