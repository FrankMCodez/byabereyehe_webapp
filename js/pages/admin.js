/**
 * Admin console (admin access): verification queue and platform stats.
 */
import { initPage } from '../app.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { getQueue, approve, getStats } from '../services/admin.js';
import { toast } from '../components/toast.js';

async function draw() {
  const [queue, stats] = await Promise.all([getQueue(), getStats()]);
  render($('#admin-queue'), queue.map((item) => html`
    <div class="list-row">
      <span>${item.approved ? '✅' : '⏳'} ${item.title}</span>
      ${item.approved
        ? html`<span class="small">Approved</span>`
        : html`<button type="button" class="btn btn-amber btn-sm" data-action="approve" data-id="${item.id}">Approve</button>`}
    </div>`));
  render($('#admin-stats'), html`
    <div><span class="small">Pending venues</span><b>${stats.pendingVenues}</b></div>
    <div><span class="small">Pending drivers</span><b>${stats.pendingDrivers}</b></div>
    <div><span class="small">Reports today</span><b>${stats.reportsToday}</b></div>
    <div><span class="small">Payments to reconcile</span><b>${stats.paymentsToReconcile}</b></div>`);
}

async function main() {
  if (!initPage('admin')) return;
  await draw();
  onAction($('#admin-queue'), {
    async approve(el) { await approve(el.dataset.id); toast('Approved'); draw(); },
  });
}

main();
