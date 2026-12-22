/**
 * Venues service. Seed data now, venues API later — same signatures.
 */
import { VENUES } from '../data/venues.js';

export async function listVenues() {
  return [...VENUES];
}

export async function getVenue(id) {
  return VENUES.find((v) => v.id === id) || null;
}
