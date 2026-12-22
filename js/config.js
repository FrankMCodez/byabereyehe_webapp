/**
 * App-wide configuration. One place to change names, environment and dates.
 */
export const APP = Object.freeze({
  name: 'BYABEREYEHE',
  company: 'Datanomics Technologies Ltd',
  tagline: 'Discover Kigali. Experience More. Get Home Safe.',
  city: 'Kigali',

  // 'development' shows the dev banner and the role switcher.
  // Switch to 'production' once real sign-in and payments exist.
  env: 'development',

  timeZone: 'Africa/Kigali',
  currency: 'RWF',

  // Pin "today" for testing (e.g. '2026-12-16'); null uses the real date in Kigali.
  today: null,

  // When the event listings were last checked against their sources.
  listingsCheckedOn: '2026-12-16',

  storagePrefix: 'byabereyehe:',
});

/** Site root URL, worked out from this file's location (js/config.js → ../). */
export const ROOT = new URL('../', import.meta.url);
