/**
 * Event organizer settings: shared sections plus organizer profile,
 * verification documents, payout details and team members.
 */
import { renderSettings } from './shared/settings-page.js';
import { $ } from '../core/dom.js';
import { currentUser } from '../services/auth.js';
import { saveSection } from '../services/settings.js';
import { updateUser } from '../services/users.js';
import { field, rules } from '../components/form-field.js';
import { verificationSection, drawVerification, payoutSection, teamSection, drawTeam, bindTeamActions } from './shared/role-sections.js';

renderSettings('organizer', {
  extraSections: [
    {
      id: 'organization', title: 'Organizer profile', icon: '🎤',
      fields: (u, s) => {
        const o = s.organization || {};
        return [
          field({ name: 'organization', label: 'Organizer or brand name', value: o.organization || u.organization || '', required: true, hint: 'Shown on your event listings.' }),
          field({ name: 'handle', label: 'Instagram or website (optional)', value: o.handle || '', placeholder: '@yourbrand' }),
          field({ name: 'bio', label: 'About your events', type: 'textarea', value: o.bio || '' }),
        ];
      },
      rules: { organization: [rules.required(), rules.minLength(3)] },
      save: (u, data) => { updateUser(u.id, { organization: data.organization }); return saveSection(u.id, 'organization', data); },
    },
    verificationSection('organizer'),
    payoutSection(),
    teamSection(),
  ],
});

const user = currentUser();
if (user && $('#verification-state')) {
  drawVerification(user);
  drawTeam(user);
  bindTeamActions(user);
}
