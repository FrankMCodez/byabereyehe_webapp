/**
 * General user settings: shared sections plus interests / home area / budget,
 * and an emergency contact for Ride Me Home trip sharing.
 */
import { renderSettings } from './shared/settings-page.js';
import { html } from '../core/dom.js';
import { CATEGORIES, BUDGETS } from '../data/categories.js';
import { AREAS } from '../data/map-layers.js';
import { saveSection } from '../services/settings.js';
import { field, rules } from '../components/form-field.js';

const slug = (c) => `int_${c.replace(/\W+/g, '_')}`;

renderSettings('user', {
  extraSections: [
    {
      id: 'preferences', title: 'Interests & preferences', icon: '✨',
      fields: (u, s) => {
        const p = s.preferences || {};
        const interests = Array.isArray(p.interests) ? p.interests : [];
        return [
          html`<fieldset class="form-field"><legend>What do you enjoy?</legend><div class="check-grid">
            ${CATEGORIES.map((c) => field({ name: slug(c), label: c, type: 'checkbox', value: interests.includes(c) }))}
          </div></fieldset>`,
          field({ name: 'homeArea', label: 'Home area', type: 'select', value: p.homeArea || u.area, options: Object.keys(AREAS).map((a) => ({ value: a, label: a })), hint: 'Used as the default Ride Me Home destination.' }),
          field({ name: 'budget', label: 'Usual budget per night out', type: 'select', value: p.budget || 'all', options: BUDGETS.map((b) => ({ value: b.value, label: b.label })) }),
          field({ name: 'car', label: 'My car (for night drivers)', value: p.car || '', placeholder: 'e.g. Toyota RAV4 · RAE 123A' }),
        ];
      },
      save: (u, data) => saveSection(u.id, 'preferences', {
        interests: CATEGORIES.filter((c) => data[slug(c)]),
        homeArea: data.homeArea,
        budget: data.budget,
        car: data.car,
      }),
    },
    {
      id: 'emergency', title: 'Emergency contact', icon: '🆘',
      fields: (u, s) => {
        const e = s.emergency || {};
        return [
          html`<p class="small">We share your live trip with this person when you turn on trip sharing, and alert them if you press SOS.</p>`,
          field({ name: 'name', label: 'Name', value: e.name || '', required: true, autocomplete: 'off' }),
          field({ name: 'phone', label: 'Mobile number', type: 'tel', value: e.phone || '', required: true, inputmode: 'tel' }),
          field({ name: 'relationship', label: 'Relationship', type: 'select', value: e.relationship || 'Friend', options: ['Friend', 'Partner', 'Family', 'Colleague', 'Other'].map((r) => ({ value: r, label: r })) }),
        ];
      },
      rules: { name: [rules.required(), rules.minLength(2)], phone: [rules.required(), rules.phoneRW()] },
      save: (u, data) => saveSection(u.id, 'emergency', data),
    },
  ],
});
