/**
 * Business owner settings: shared sections plus business profile,
 * verification documents, payout details and default opening hours.
 * (Staff have their own page.)
 */
import { renderSettings } from './shared/settings-page.js';
import { html, $ } from '../core/dom.js';
import { currentUser } from '../services/auth.js';
import { saveSection } from '../services/settings.js';
import { updateUser } from '../services/users.js';
import { field, rules } from '../components/form-field.js';
import { verificationSection, drawVerification, payoutSection } from './shared/role-sections.js';

const TIME = (v) => (v && !/^\d{2}:\d{2}$/.test(v) ? 'Use HH:MM.' : '');

renderSettings('business', {
  extraSections: [
    {
      id: 'business', title: 'Business profile', icon: '🏢',
      fields: (u, s) => {
        const b = s.business || {};
        return [
          field({ name: 'businessName', label: 'Business name', value: b.businessName || u.businessName || '', required: true }),
          field({ name: 'registration', label: 'Company registration number (optional)', value: b.registration || '', inputmode: 'numeric', hint: 'Your RDB / TIN number.' }),
          field({ name: 'contactPhone', label: 'Bookings phone', type: 'tel', value: b.contactPhone || u.phone, required: true, inputmode: 'tel' }),
        ];
      },
      rules: { businessName: [rules.required(), rules.minLength(3)], registration: [rules.pattern(/^\d{6,12}$/, 'Use 6–12 digits.')], contactPhone: [rules.required(), rules.phoneRW()] },
      save: (u, data) => { updateUser(u.id, { businessName: data.businessName }); return saveSection(u.id, 'business', data); },
    },
    verificationSection('business'),
    payoutSection(),
    {
      id: 'hours', title: 'Opening-hours defaults', icon: '🕒',
      fields: (u, s) => {
        const h = s.hours || {};
        return [
          html`<p class="small">Used when you add a new venue or reset a day. Edit each venue's hours on its page.</p>`,
          field({ name: 'open', label: 'Usually opens', type: 'time', value: h.open || '17:00', required: true }),
          field({ name: 'close', label: 'Usually closes', type: 'time', value: h.close || '23:00', required: true }),
          field({ name: 'closedMonday', label: 'Closed on Mondays', type: 'checkbox', value: h.closedMonday ?? true }),
        ];
      },
      rules: { open: [rules.required(), TIME], close: [rules.required(), TIME] },
      save: (u, data) => saveSection(u.id, 'hours', data),
    },
  ],
});

const user = currentUser();
if (user && $('#verification-state')) drawVerification(user);
