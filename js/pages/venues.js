/**
 * Venues directory.
 */
import { initPage } from '../app.js';
import { render, $ } from '../core/dom.js';
import { listVenues } from '../services/venues.js';
import { listEvents, isPast } from '../services/events.js';
import { venueCard } from '../components/venue-card.js';

async function main() {
  if (!initPage('venues')) return;
  const [venues, events] = await Promise.all([listVenues(), listEvents()]);
  const upcomingAt = (id) => events.filter((e) => e.venueId === id && !isPast(e)).length;
  render($('#venue-grid'), venues
    .map((v) => ({ v, n: upcomingAt(v.id) }))
    .sort((a, b) => b.n - a.n || a.v.name.localeCompare(b.v.name))
    .map(({ v, n }) => venueCard(v, n)));
}

main();
