/**
 * Business owner: reviews of my venues, with replies shown on the venue page.
 */
import { initShell } from '../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { listOwnedVenues } from '../services/venues.js';
import { listReviewsForOwner, averageRating, replyToReview } from '../services/business.js';
import { field, validateForm, rules } from '../components/form-field.js';
import { statGrid } from '../components/stat-card.js';
import { emptyState } from '../components/empty-state.js';
import { starsText } from '../components/stars.js';
import { toast } from '../components/toast.js';

let user;
let venues = [];
let filter = 'all';
let editing = '';

async function draw() {
  const reviews = await listReviewsForOwner(user.id);
  const shown = reviews.filter((r) => filter === 'all' || (filter === 'unanswered' ? !r.reply : r.rating <= 3));
  const avg = averageRating(reviews);
  const demo = reviews.some((r) => r.demo);
  render($('#page-root'), html`
    ${statGrid([
      { label: 'Average rating', value: avg ? html`${avg} ${starsText(avg)}` : '—', icon: '⭐', demo },
      { label: 'Reviews', value: reviews.length, icon: '💬' },
      { label: 'Waiting for a reply', value: reviews.filter((r) => !r.reply).length, icon: '✍️' },
    ])}
    <div class="chips mb-2" role="group" aria-label="Show reviews">
      ${[['all', 'All'], ['unanswered', 'No reply yet'], ['low', '3★ and below']].map(([v, l]) => html`<button type="button" class="chip" data-action="filter" data-value="${v}" aria-pressed="${filter === v ? 'true' : 'false'}">${l}</button>`)}
    </div>
    <div class="stack-lg">${shown.length ? shown.map((r) => html`
      <article class="panel review">
        <div class="panel-head"><h2 class="booking-title">${r.author} ${r.demo ? html`<span class="demo-tag">Demo</span>` : ''}</h2><span class="small">${starsText(r.rating)} · ${r.date}${venues.length > 1 ? ` · ${(venues.find((v) => v.id === r.venueId) || {}).name}` : ''}</span></div>
        <p>${r.text}</p>
        ${r.reply && editing !== r.id ? html`<p class="review-reply"><b>Your reply:</b> ${r.reply}</p><button type="button" class="btn btn-outline btn-sm" data-action="edit" data-id="${r.id}">Edit reply</button>`
          : html`<form class="form" data-review="${r.id}" novalidate>
              ${field({ name: `reply_${r.id}`, label: r.reply ? 'Edit your reply' : 'Reply publicly', type: 'textarea', rows: 2, value: r.reply })}
              <div class="row"><button type="submit" class="btn btn-amber btn-sm">Post reply</button>${editing === r.id ? html`<button type="button" class="btn btn-outline btn-sm" data-action="edit" data-id="">Cancel</button>` : ''}</div>
            </form>`}
      </article>`) : emptyState({ title: reviews.length ? 'No reviews match' : 'No reviews yet', text: 'Guests who were checked in can review your venue.' })}</div>`);
}

async function main() {
  const ctx = initShell('business/reviews');
  if (!ctx) return;
  user = ctx.user;
  venues = await listOwnedVenues(user.id);
  await draw();
  const root = $('#page-root');
  root.addEventListener('submit', async (e) => {
    const form = e.target.closest('form[data-review]');
    if (!form) return;
    e.preventDefault();
    const id = form.dataset.review;
    const data = validateForm(form, { [`reply_${id}`]: [rules.required('Write a reply first.'), rules.minLength(2)] });
    if (!data) return;
    try {
      await replyToReview(user, id, data[`reply_${id}`]);
      editing = '';
      toast('Reply posted on your venue page');
      draw();
    } catch (err) { toast(err.message); }
  });
  onAction(root, {
    filter(btn) { filter = btn.dataset.value; draw(); },
    edit(btn) { editing = btn.dataset.id; draw(); },
  });
}

main();
