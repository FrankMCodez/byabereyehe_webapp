/**
 * Platform configuration: commissions and feature flags.
 * DEMO: Super Admin edits are stored on this device. BACKEND TODO: /platform/config.
 */
import { PLATFORM_DEFAULTS } from '../data/platform.js';
import { storage } from '../core/storage.js';

const KEY = 'platformConfig';

export function getConfig() {
  const saved = storage.get(KEY, {}) || {};
  return {
    commissions: { ...PLATFORM_DEFAULTS.commissions, ...(saved.commissions || {}) },
    flags: { ...PLATFORM_DEFAULTS.flags, ...(saved.flags || {}) },
  };
}

export function saveConfig(patch) {
  const current = storage.get(KEY, {}) || {};
  storage.set(KEY, {
    commissions: { ...(current.commissions || {}), ...(patch.commissions || {}) },
    flags: { ...(current.flags || {}), ...(patch.flags || {}) },
  });
}

export function isEnabled(flag) {
  return !!getConfig().flags[flag];
}

/** Service fee on a paid ticket subtotal, rounded to the nearest 100 RWF. */
export function ticketFee(subtotal) {
  if (!subtotal) return 0;
  return Math.round((subtotal * getConfig().commissions.ticketingFee) / 100 / 100) * 100;
}
