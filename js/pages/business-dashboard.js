/**
 * Business owner dashboard. Starter layout plus the demo venue figures
 * carried over from the old Business page; the full owner tools arrive in step 3.
 */
import { renderRoleHome } from './shared/role-home.js';
import { html, render } from '../core/dom.js';
import { getDashboard } from '../services/business.js';
import { statGrid } from '../components/stat-card.js';
import { loadingBlock, errorBlock } from '../components/data-table.js';

renderRoleHome('business', {
  async extra(user, el) {
    render(el, loadingBlock('Loading your figures…'));
    try {
      const d = await getDashboard();
      render(el, html`
        <section aria-labelledby="week-title">
          <h2 id="week-title" class="section-title">This week</h2>
          ${statGrid(d.kpis.map((k) => ({ label: k.label, value: k.value.toLocaleString('en-US'), demo: true })))}
        </section>`);
    } catch {
      render(el, errorBlock("Couldn't load this week's figures."));
    }
  },
});
