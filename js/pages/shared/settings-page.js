/**
 * Settings page shared by every role. Common sections: Profile, Account &
 * security, Notifications, Appearance, Language, Privacy. Roles add their own
 * sections with `extraSections` (same shape as SECTIONS below).
 *
 * Each section is its own form: validate inline → save to this device → toast.
 */
import { initShell } from '../../components/dashboard-shell.js';
import { html, render, onAction, $ } from '../../core/dom.js';
import { getTheme, setTheme, getSeason, setSeason } from '../../core/preferences.js';
import { AREAS } from '../../data/map-layers.js';
import { getSettings, saveSection } from '../../services/settings.js';
import { updateUser } from '../../services/users.js';
import { logAction } from '../../services/audit.js';
import { field, validateForm, rules, clearErrors } from '../../components/form-field.js';
import { confirmAction } from '../../components/modal.js';
import { toast } from '../../components/toast.js';

const AREA_OPTIONS = [...Object.keys(AREAS), 'Other'].map((a) => ({ value: a, label: a }));

const SECTIONS = [
  {
    id: 'profile', title: 'Profile', icon: '👤',
    fields: (u, s) => [
      field({ name: 'name', label: 'Full name', value: s.profile?.name ?? u.name, required: true, autocomplete: 'name' }),
      field({ name: 'email', label: 'Email', type: 'email', value: s.profile?.email ?? u.email, required: true, autocomplete: 'email' }),
      field({ name: 'phone', label: 'Mobile number', type: 'tel', value: s.profile?.phone ?? u.phone, required: true, inputmode: 'tel', autocomplete: 'tel', hint: 'Rwandan mobile, e.g. 078 123 4567' }),
      field({ name: 'area', label: 'Area', type: 'select', value: s.profile?.area ?? u.area, options: AREA_OPTIONS }),
      field({ name: 'about', label: 'About', type: 'textarea', value: s.profile?.about ?? u.about }),
    ],
    rules: { name: [rules.required(), rules.minLength(3)], email: [rules.required(), rules.email()], phone: [rules.required(), rules.phoneRW()] },
    save: (u, data) => { updateUser(u.id, { name: data.name, email: data.email, phone: data.phone, area: data.area, about: data.about }); return saveSection(u.id, 'profile', data); },
  },
  {
    id: 'security', title: 'Account & security', icon: '🔒',
    fields: () => [
      field({ name: 'current', label: 'Current password', type: 'password', required: true, autocomplete: 'current-password' }),
      field({ name: 'next', label: 'New password', type: 'password', required: true, autocomplete: 'new-password', hint: 'At least 8 characters, with a letter and a number.' }),
      field({ name: 'confirm', label: 'Confirm new password', type: 'password', required: true, autocomplete: 'new-password' }),
    ],
    rules: {
      current: [rules.required()],
      next: [rules.required(), rules.minLength(8), rules.pattern(/(?=.*[A-Za-z])(?=.*\d)/, 'Include at least one letter and one number.')],
      confirm: [rules.required(), rules.matches('next', 'Passwords don\'t match.')],
    },
    save: (u, data, form) => { form.reset(); logAction(u, 'account.password_change', u.name); return Promise.resolve(); },
    saveLabel: 'Change password',
    toast: 'Password changed (demo — nothing is stored).',
    after: () => html`
      <h3 class="sub-title">Signed-in sessions</h3>
      <ul class="session-list">
        <li><b>This browser</b><span class="small">Active now</span></li>
        <li><b>Chrome on Android · Kigali</b><span class="small">2 days ago · demo</span></li>
      </ul>
      <button type="button" class="btn btn-outline btn-sm" data-action="sign-out-others">Sign out other sessions</button>`,
  },
  {
    id: 'notifications', title: 'Notifications', icon: '🔔',
    fields: (u, s) => [
      html`<p class="small">What should we tell you about?</p>`,
      field({ name: 'bookings', label: 'Bookings and tickets', type: 'checkbox', value: s.notifications.bookings }),
      field({ name: 'rides', label: 'Rides and trips', type: 'checkbox', value: s.notifications.rides }),
      field({ name: 'approvals', label: 'Approvals and verification', type: 'checkbox', value: s.notifications.approvals }),
      field({ name: 'payouts', label: 'Payouts and payments', type: 'checkbox', value: s.notifications.payouts }),
      field({ name: 'promotions', label: 'Offers and news', type: 'checkbox', value: s.notifications.promotions }),
      html`<p class="small">How?</p>`,
      field({ name: 'inApp', label: 'In the app', type: 'checkbox', value: s.notifications.inApp }),
      field({ name: 'sms', label: 'SMS', type: 'checkbox', value: s.notifications.sms }),
      field({ name: 'email', label: 'Email', type: 'checkbox', value: s.notifications.email }),
    ],
    save: (u, data) => saveSection(u.id, 'notifications', data),
  },
  {
    id: 'appearance', title: 'Appearance', icon: '🎨',
    fields: () => [
      field({ name: 'theme', label: 'Colour theme', type: 'radio', value: getTheme(), options: [{ value: 'light', label: '☀️ Light' }, { value: 'dark', label: '🌙 Dark' }] }),
      field({ name: 'season', label: 'Season look', type: 'radio', value: getSeason(), options: [{ value: 'normal', label: 'Normal' }, { value: 'festive', label: '🎄 Festive' }], hint: 'Changes apply instantly.' }),
    ],
    save: (u, data) => { setTheme(data.theme); setSeason(data.season); return Promise.resolve(); },
    live: true,
  },
  {
    id: 'language', title: 'Language', icon: '🌐',
    fields: (u, s) => [
      field({ name: 'language', label: 'Language', type: 'radio', value: s.language.language, options: [{ value: 'en', label: 'English' }, { value: 'rw', label: 'Kinyarwanda' }], hint: 'Kinyarwanda translation is coming soon — the app stays in English for now.' }),
    ],
    save: (u, data) => saveSection(u.id, 'language', data),
  },
  {
    id: 'privacy', title: 'Privacy', icon: '🛡️',
    fields: (u, s) => [
      field({ name: 'profileVisible', label: 'Show my name to venues and organizers I book with', type: 'checkbox', value: s.privacy.profileVisible }),
      field({ name: 'shareTrips', label: 'Share my live trip with my emergency contact by default', type: 'checkbox', value: s.privacy.shareTrips }),
      field({ name: 'analytics', label: 'Help improve Byabereyehe with anonymous usage data', type: 'checkbox', value: s.privacy.analytics }),
    ],
    save: (u, data) => saveSection(u.id, 'privacy', data),
  },
];

export function renderSettings(role, { extraSections = [] } = {}) {
  const ctx = initShell(`${role}/settings`);
  if (!ctx) return;
  const { user } = ctx;
  const sections = [...SECTIONS.slice(0, 1), ...extraSections, ...SECTIONS.slice(1)];
  const settings = getSettings(user.id);
  const root = $('#settings-root');

  render(root, html`
    <nav class="settings-nav" aria-label="Settings sections">
      ${sections.map((s) => html`<a href="#${s.id}"><span aria-hidden="true">${s.icon}</span> ${s.title}</a>`)}
    </nav>
    <div class="settings-sections">
      ${sections.map((s) => html`
        <section class="panel settings-section" id="${s.id}" aria-labelledby="${s.id}-title">
          <h2 id="${s.id}-title"><span aria-hidden="true">${s.icon}</span> ${s.title}</h2>
          <form class="form" data-section="${s.id}" novalidate>
            ${s.fields(user, settings)}
            ${s.live ? '' : html`<button type="submit" class="btn btn-amber">${s.saveLabel || 'Save'}</button>`}
          </form>
          ${s.after ? s.after(user, settings) : ''}
        </section>`)}
    </div>`);

  const byId = Object.fromEntries(sections.map((s) => [s.id, s]));

  root.addEventListener('submit', async (e) => {
    const form = e.target.closest('form[data-section]');
    if (!form) return;
    e.preventDefault();
    const section = byId[form.dataset.section];
    const data = validateForm(form, section.rules || {});
    if (!data) return;
    try {
      await section.save(user, data, form);
      clearErrors(form);
      toast(section.toast || `${section.title} saved`);
    } catch (err) {
      toast(err.message || 'Could not save');
    }
  });

  // Live sections (Appearance) save on every change, without losing place.
  root.addEventListener('change', (e) => {
    const form = e.target.closest('form[data-section]');
    if (!form || !byId[form.dataset.section].live) return;
    const section = byId[form.dataset.section];
    section.save(user, validateForm(form, {}), form).then(() => toast(`${section.title} updated`));
  });

  onAction(root, {
    async 'sign-out-others'() {
      if (await confirmAction({ title: 'Sign out other sessions?', message: 'Every other device signed in to this account will be signed out.', confirmLabel: 'Sign them out', danger: true })) {
        toast('Other sessions signed out (demo)');
      }
    },
  });

  if (window.location.hash) {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView();
  }
}
