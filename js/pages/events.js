/**
 * Events: search, date / budget / category filters, sorting.
 * Filters are mirrored in the URL (?q=&when=&budget=&sort=&cat=&past=1) so a
 * filtered list can be bookmarked or shared.
 */
import { initPage } from '../app.js';
import { html, render, onAction, $ } from '../core/dom.js';
import { param, setParams } from '../core/router.js';
import { todayISO, shortDate, plural } from '../core/format.js';
import { CATEGORIES, BUDGETS } from '../data/categories.js';
import { listEvents, isPast, isOn, isThisWeekend, byDate } from '../services/events.js';
import { eventCard, bindEventCardActions } from '../components/event-card.js';
import { emptyState } from '../components/empty-state.js';

const SORTS = {
  date: byDate,
  low: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
  high: (a, b) => (b.price ?? -1) - (a.price ?? -1),
  title: (a, b) => a.title.localeCompare(b.title),
};

const DEFAULTS = { q: '', when: 'upcoming', budget: 'all', sort: 'date', cat: 'All', past: false };

let events = [];
let state = { ...DEFAULTS };
const form = () => $('#filters');

function readStateFromURL() {
  state = {
    q: param('q') || DEFAULTS.q,
    when: param('when') || DEFAULTS.when,
    budget: BUDGETS.some((b) => b.value === param('budget')) ? param('budget') : DEFAULTS.budget,
    sort: SORTS[param('sort')] ? param('sort') : DEFAULTS.sort,
    cat: ['All', ...CATEGORIES].includes(param('cat')) ? param('cat') : DEFAULTS.cat,
    past: param('past') === '1',
  };
}

function writeStateToURL() {
  setParams({
    q: state.q,
    when: state.when !== DEFAULTS.when ? state.when : '',
    budget: state.budget !== DEFAULTS.budget ? state.budget : '',
    sort: state.sort !== DEFAULTS.sort ? state.sort : '',
    cat: state.cat !== DEFAULTS.cat ? state.cat : '',
    past: state.past ? '1' : '',
  });
}

function dateOptions() {
  const today = todayISO();
  const dates = [...new Set(events.filter((e) => state.past || !isPast(e, today)).map((e) => e.date))].sort();
  return [
    ['upcoming', state.past ? 'All dates' : 'All upcoming'],
    ['today', `Today — ${shortDate(today)}`],
    ['weekend', 'This weekend'],
    ...dates.map((d) => [d, shortDate(d)]),
  ];
}

function renderControls() {
  const f = form();
  f.q.value = state.q;
  render(f.when, dateOptions().map(([v, label]) => html`<option value="${v}">${label}</option>`));
  f.when.value = state.when;
  if (f.when.value !== state.when) { state.when = DEFAULTS.when; f.when.value = state.when; }
  render(f.budget, BUDGETS.map((b) => html`<option value="${b.value}">${b.label}</option>`));
  f.budget.value = state.budget;
  f.sort.value = state.sort;
  f.past.checked = state.past;
  render($('#category-chips'), ['All', ...CATEGORIES].map((c) => html`
    <button type="button" class="chip" data-action="category" data-value="${c}" aria-pressed="${c === state.cat ? 'true' : 'false'}">${c}</button>`));
}

function matches(event, today) {
  if (!state.past && isPast(event, today)) return false;
  if (state.cat !== 'All' && event.category !== state.cat) return false;
  if (state.when === 'today' && !isOn(event, today)) return false;
  if (state.when === 'weekend' && !isThisWeekend(event, today)) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(state.when) && !isOn(event, state.when)) return false;
  if (state.budget === 'free' && event.price !== 0) return false;
  const budget = BUDGETS.find((b) => b.value === state.budget);
  if (budget && budget.test && !budget.test(event.price)) return false;
  if (state.q) {
    const haystack = `${event.title} ${event.venueName} ${event.category} ${event.area}`.toLowerCase();
    if (!haystack.includes(state.q.toLowerCase())) return false;
  }
  return true;
}

function renderResults() {
  const today = todayISO();
  const list = events.filter((e) => matches(e, today)).sort(SORTS[state.sort]);
  $('#result-count').textContent = `${plural(list.length, 'event')} found · prices and times as listed on each source`;
  render($('#event-grid'), list.length
    ? list.map((e) => eventCard(e))
    : emptyState({
      title: '😕 Nothing matches those filters',
      text: 'Kigali still has plenty on — clear the filters to see everything coming up.',
      action: html`<button type="button" class="btn btn-amber" data-action="clear-filters">Clear filters</button>`,
    }));
}

function update(changes) {
  state = { ...state, ...changes };
  writeStateToURL();
  renderControls();
  renderResults();
}

async function main() {
  if (!initPage('events')) return;
  events = await listEvents();
  readStateFromURL();
  renderControls();
  renderResults();

  const f = form();
  f.addEventListener('submit', (e) => e.preventDefault());
  f.q.addEventListener('input', () => { state.q = f.q.value.trim(); writeStateToURL(); renderResults(); });
  f.addEventListener('change', (e) => {
    const { name } = e.target;
    if (name === 'past') update({ past: f.past.checked });
    else if (['when', 'budget', 'sort'].includes(name)) update({ [name]: e.target.value });
  });
  onAction($('#main'), {
    category: (el) => update({ cat: el.dataset.value }),
    'clear-filters': () => update({ ...DEFAULTS }),
  });
  bindEventCardActions($('#event-grid'), () => events);
}

main();
