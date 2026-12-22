/** Event organizer profile: shared profile plus organization and event counts. */
import { renderProfile } from './shared/profile-page.js';
import { getSettings } from '../services/settings.js';
import { listOrganizerEvents, displayStatus } from '../services/events.js';

renderProfile('organizer', {
  async extraRows(user) {
    const o = getSettings(user.id).organization || {};
    const events = await listOrganizerEvents(user.id);
    const count = (s) => events.filter((e) => displayStatus(e) === s).length;
    return [
      ['Organizer name', o.organization || user.organization],
      ['Online', o.handle || 'Not set'],
      ['Events', `${count('live')} live · ${count('pending')} waiting for review · ${count('draft')} drafts · ${count('past')} past`],
    ];
  },
});
