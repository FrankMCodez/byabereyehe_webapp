/**
 * System admin dashboard. Step 3 adds a working approvals list (events,
 * venues, verifications): approve, or reject with a reason. The full
 * approvals queue, moderation and support arrive in step 5.
 */
import { renderRoleHome } from './shared/role-home.js';
import { html, render, onAction } from '../core/dom.js';
import { timeAgo } from '../core/format.js';
import { listApprovals, decide, APPROVAL_TYPES } from '../services/approvals.js';
import { statGrid } from '../components/stat-card.js';
import { statusPill } from '../components/status-pill.js';
import { dataTable, loadingBlock, errorBlock } from '../components/data-table.js';
import { confirmAction, reasonModal } from '../components/modal.js';
import { toast } from '../components/toast.js';

const ICON = { event: '🎤', venue: '🏢', verification: '🪪' };

renderRoleHome('admin', {
  extra(user, el) {
    const draw = async () => {
      render(el, loadingBlock('Loading the queue…'));
      try {
        const all = await listApprovals();
        const pending = all.filter((a) => a.status === 'pending');
        const decided = all.filter((a) => ['approved', 'rejected'].includes(a.status)).slice(0, 5);
        const count = (t) => pending.filter((a) => a.type === t).length;
        render(el, html`
          <section aria-labelledby="ops-title">
            <h2 id="ops-title" class="section-title">Waiting for review</h2>
            ${statGrid([
              { label: 'Events', value: count('event'), icon: '🎤' },
              { label: 'Venues', value: count('venue'), icon: '🏢' },
              { label: 'Verifications', value: count('verification'), icon: '🪪' },
            ])}
          </section>
          <section class="panel" aria-labelledby="queue-title">
            <h2 id="queue-title">Approvals</h2>
            ${dataTable({
              caption: 'Approvals waiting for review',
              columns: [
                { label: 'Type', render: (a) => `${ICON[a.type]} ${APPROVAL_TYPES[a.type]}` },
                { label: 'Item', render: (a) => html`<b>${a.title}</b><span class="small"> · ${a.submittedByName} · ${timeAgo(a.submittedAt)}${a.data.fileName ? ` · ${a.data.fileName}` : ''}</span>` },
                { label: 'Action', align: 'end', render: (a) => html`<span class="row">
                  <button type="button" class="btn btn-amber btn-sm" data-action="approve" data-id="${a.id}" data-title="${a.title}">Approve</button>
                  <button type="button" class="btn btn-outline btn-sm" data-action="reject" data-id="${a.id}" data-title="${a.title}">Reject</button></span>` },
              ],
              rows: pending,
              empty: { title: 'Queue is clear', text: 'New events, venues and verifications appear here.' },
            })}
            ${decided.length ? html`<h3 class="sub-title">Recently decided</h3><ul class="link-list">${decided.map((a) => html`<li><span><b>${a.title}</b><span class="small">${APPROVAL_TYPES[a.type]} · ${a.decidedByName}${a.reason ? ` · ${a.reason}` : ''}</span></span>${statusPill(a.status)}</li>`)}</ul>` : ''}
          </section>`);
      } catch (err) {
        console.error(err);
        render(el, errorBlock("Couldn't load the queue."));
      }
    };
    draw();
    onAction(el, {
      async approve(btn) {
        if (!await confirmAction({ title: `Approve “${btn.dataset.title}”?`, message: 'It goes live (or the account is verified) and the applicant is notified.', confirmLabel: 'Approve' })) return;
        try { await decide(btn.dataset.id, { approve: true, by: user }); toast('Approved — the applicant was notified'); } catch (err) { toast(err.message); }
        draw();
      },
      async reject(btn) {
        const reason = await reasonModal({ title: `Reject “${btn.dataset.title}”?`, message: 'The applicant sees your reason and can fix it and resubmit.', label: 'Reason', confirmLabel: 'Reject' });
        if (!reason) return;
        try { await decide(btn.dataset.id, { approve: false, reason, by: user }); toast('Rejected — the applicant was notified'); } catch (err) { toast(err.message); }
        draw();
      },
      retry: draw,
    });
  },
});
