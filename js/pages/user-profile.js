/** General user profile: shared profile plus interests, home area and activity. */
import { renderProfile } from './shared/profile-page.js';
import { getSettings } from '../services/settings.js';
import { listBookings } from '../services/bookings.js';
import { listTrips } from '../services/rides.js';
import { listSavedIds } from '../services/saved.js';

renderProfile('user', {
  async extraRows(user) {
    const s = getSettings(user.id);
    const p = s.preferences || {};
    const [bookings, trips] = await Promise.all([listBookings({ userId: user.id }), listTrips({ userId: user.id })]);
    return [
      ['Interests', Array.isArray(p.interests) && p.interests.length ? p.interests.join(', ') : 'Not set'],
      ['Home area', p.homeArea || user.area],
      ['Emergency contact', s.emergency && s.emergency.name ? `${s.emergency.name} (${s.emergency.relationship})` : 'Not set'],
      ['Activity', `${bookings.length} bookings · ${trips.filter((t) => t.status === 'completed').length} rides · ${listSavedIds().length} saved events`],
    ];
  },
});
