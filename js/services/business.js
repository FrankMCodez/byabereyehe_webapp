/**
 * Business dashboard service (venue analytics, recurring schedule).
 * BACKEND TODO: GET /business/:venueId/dashboard
 */
import { BUSINESS } from '../data/business.js';
import { getVenue } from './venues.js';

export async function getDashboard() {
  const venue = await getVenue(BUSINESS.venueId);
  return { ...BUSINESS, venue };
}
