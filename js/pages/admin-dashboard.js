/**
 * System admin dashboard. Starter layout plus the verification queue carried
 * over from the old Admin page; the full approvals queue arrives in step 5.
 */
import { renderRoleHome } from './shared/role-home.js';
import { html, render, onAction } from '../core/dom.js';
import { getQueue, approve, getStats } from '../services/admin.js';
import { logAction } from '../services/audit.js';
import { statGrid } from '../components/stat-card.js';
import { statusPill } from '../components/status-pill.js';
import { dataTable, loadingBlock, errorBlock } from '../components/data-table.js';
import { confirmAction } from '../components/modal.js';
import { toast } from '../components/toast.js';

renderRoleHome('admin', {
  extra(user, el) {
    const draw = async () => {
      render(el, loadingBlock('Loading the queue…'));
      try {
        const [queue, stats] = await Promise.all([getQueue(), getStats()]);
        render(el, html`
          <section aria-labelledby="ops-title">
            <h2 id="ops-title" class="section-title">Operations</h2>
            ${statGrid([
              { label: 'Pending venues', value: stats.pendingVenues, icon: '🏢' },
              { label: 'Pending drivers', value: stats.pendingDrivers, icon: '🚗', demo: true },
              { label: 'Reports today', value: stats.reportsToday, icon: '🚩', demo: true },
              { label: 'Payments to reconcile', value: stats.paymentsToReconcile, icon: '💰', demo: true },
            ])}
          </section>
          <section class="panel" aria-labelledby="queue-title">
            <h2 id="queue-title">Verification queue <span class="demo-tag">Demo</span></h2>
            ${dataTable({
              caption: 'Verification queue',
              columns: [
                { label: 'Item', key: 'title' },
                { label: 'Status', render: (q) => statusPill(q.approved ? 'approved' : 'pending') },
                { label: 'Action', align: 'end', render: (q) => (q.approved ? '—' : html`<button type="button" class="btn btn-amber btn-sm" data-action="approve" data-id="${q.id}">Approve</button>`) },
              ],
              rows: queue,
              empty: { title: 'Queue is clear', text: 'Nothing is waiting for review.' },
            })}
          </section>`);
      } catch {
        render(el, errorBlock("Couldn't load the queue."));
      }
    };
    draw();
    onAction(el, {
      async approve(btn) {
        const ok = await confirmAction({ title: 'Approve this item?', message: 'It will be marked as verified.', confirmLabel: 'Approve' });
        if (!ok) return;
        await approve(btn.dataset.id);
        logAction(user, 'approval.approve', btn.dataset.id, 'Verification queue (demo)');
        toast('Approved (demo)');
        draw();
      },
      retry: draw,
    });
  },
});
