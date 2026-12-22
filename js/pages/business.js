/**
 * Business dashboard (partner access): KPIs, weekly reach, recurring schedule.
 */
import { initPage } from '../app.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { getDashboard } from '../services/business.js';
import { toast } from '../components/toast.js';

const SOON = 'Arrives with the business API — coming in the next phase';

async function main() {
  if (!initPage('business')) return;
  const d = await getDashboard();
  render($('#business-root'), html`
    <div class="page-head">
      <h1>Business dashboard</h1>
      <p>${d.venue ? html`<a href="${url('venue', { id: d.venue.id })}">${d.venue.name}</a> · ` : ''}Profile, recurring schedule, promotions and reservations.</p>
    </div>
    <section class="kpi" aria-label="This week">
      ${d.kpis.map((k) => html`<div><span class="small">${k.label}</span><b>${k.value.toLocaleString('en-US')}</b></div>`)}
    </section>
    <div class="two-col mt-2">
      <section class="panel" aria-labelledby="reach-title">
        <h2 id="reach-title">Weekly reach</h2>
        ${d.weeklyReach.map((r) => html`<div class="bar-row"><span>${r.day}</span><div class="bar"><i style="width:${r.percent}%"></i></div><span>${r.percent}%</span></div>`)}
        <button type="button" class="btn btn-outline btn-sm mt-1" data-action="soon">Promote an event</button>
      </section>
      <section class="panel" aria-labelledby="schedule-title">
        <h2 id="schedule-title">Recurring schedule</h2>
        <table class="table">
          <thead><tr><th scope="col">Day</th><th scope="col">Night</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead>
          <tbody>
            ${d.schedule.map((s) => html`<tr><td>${s.day}</td><td>${s.night}</td><td><button type="button" class="btn btn-dark btn-sm" data-action="soon" aria-label="Edit ${s.night}">Edit</button></td></tr>`)}
          </tbody>
        </table>
      </section>
    </div>`);
  onAction($('#business-root'), { soon: () => toast(SOON) });
}

main();
