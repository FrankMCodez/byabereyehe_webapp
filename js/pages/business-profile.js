/** Business owner profile: shared profile plus business and venues. */
import { renderProfile } from './shared/profile-page.js';
import { getSettings } from '../services/settings.js';
import { listOwnedVenues } from '../services/venues.js';

renderProfile('business', {
  async extraRows(user) {
    const b = getSettings(user.id).business || {};
    const venues = await listOwnedVenues(user.id);
    return [
      ['Business', b.businessName || user.businessName],
      ['Bookings phone', b.contactPhone || user.phone],
      ['Venues', venues.map((v) => `${v.name}${v.status === 'live' ? '' : ` (${v.status})`}`).join(', ') || 'None yet'],
    ];
  },
});
