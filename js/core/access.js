/**
 * Roles, capabilities and the permission matrix (role → capabilities).
 *
 * A route's `access` is either 'public', 'signed-in', or a capability such as
 * 'area.driver'. The default matrix below can be edited by the Super Admin
 * (stored on this device in the demo); 'permissions.manage' can never be
 * removed from the Super Admin so the platform can't lock itself out.
 *
 * DEMO: real enforcement must happen on the server once the backend exists.
 */
import { storage } from './storage.js';

export const ROLES = Object.freeze({
  user:       { label: 'General user',           short: 'User',         icon: '🙋', summary: 'Discovers events and venues, plans with friends, books, and gets a ride home.' },
  business:   { label: 'Business owner',         short: 'Business',     icon: '🏢', summary: 'Runs a venue: profile, tables, offers and bookings.' },
  organizer:  { label: 'Event organizer',        short: 'Organizer',    icon: '🎤', summary: 'Creates events, sells tickets and checks in attendees.' },
  driver:     { label: 'Night driver (Umusare)', short: 'Night driver', icon: '🚗', summary: "Verified driver who drives customers home in the customer's own car." },
  provider:   { label: 'Private car provider',   short: 'Car provider', icon: '🚖', summary: 'Provides private cabs (car + driver) for hire.' },
  admin:      { label: 'System admin',           short: 'Admin',        icon: '🛡️', summary: 'Runs day-to-day operations: approvals, moderation, support.' },
  superadmin: { label: 'Super admin',            short: 'Super admin',  icon: '👑', summary: 'Full platform control: permissions, finances, system settings, audit.' },
});

export const ROLE_KEYS = Object.freeze(Object.keys(ROLES));

export const CAPABILITIES = Object.freeze({
  'area.user': 'Open the General user area',
  'area.business': 'Open the Business owner area',
  'area.organizer': 'Open the Event organizer area',
  'area.driver': 'Open the Night driver area',
  'area.provider': 'Open the Private car provider area',
  'area.admin': 'Open the System admin area',
  'area.superadmin': 'Open the Super admin area',
  'bookings.create': 'Book tickets and tables',
  'rides.request': 'Request Ride Me Home or a private cab',
  'venues.manage': 'Manage venues, tables and offers',
  'events.create': 'Create events and submit them for approval',
  'rides.drive': 'Accept and drive trips',
  'cars.manage': 'Manage cars and drivers',
  'approvals.decide': 'Approve or reject events, venues and verifications',
  'moderation': 'Moderate content and users',
  'users.manage': 'Search, suspend and change roles of users',
  'support': 'Answer support tickets',
  'finance.manage': 'Commissions, payout and refund approvals',
  'settings.system': 'System settings and feature flags',
  'permissions.manage': 'Edit roles and permissions',
  'audit.view': 'View the audit log',
});

const ADMIN_CAPS = ['area.admin', 'approvals.decide', 'moderation', 'users.manage', 'support'];

const DEFAULT_MATRIX = Object.freeze({
  user: ['area.user', 'bookings.create', 'rides.request'],
  business: ['area.business', 'venues.manage', 'bookings.create'],
  organizer: ['area.organizer', 'events.create', 'bookings.create'],
  driver: ['area.driver', 'rides.drive'],
  provider: ['area.provider', 'cars.manage', 'rides.drive'],
  admin: ADMIN_CAPS,
  superadmin: Object.keys(CAPABILITIES),
});

const LOCKED = { superadmin: ['permissions.manage', 'area.superadmin'] };

/** Current matrix: defaults, overridden by the Super Admin's saved edits. */
export function getMatrix() {
  const saved = storage.get('permissions');
  const matrix = {};
  ROLE_KEYS.forEach((role) => {
    const caps = saved && Array.isArray(saved[role]) ? saved[role] : DEFAULT_MATRIX[role];
    matrix[role] = [...new Set([...caps, ...(LOCKED[role] || [])])];
  });
  return matrix;
}

export function saveMatrix(matrix) {
  storage.set('permissions', matrix);
}

export function resetMatrix() {
  storage.remove('permissions');
}

export function isLocked(role, capability) {
  return (LOCKED[role] || []).includes(capability);
}

export function hasCapability(user, capability) {
  return !!user && getMatrix()[user.role].includes(capability);
}

/** Can this user (or null for a guest) open a route with the given access value? */
export function canAccess(access, user) {
  if (!access || access === 'public') return true;
  if (access === 'signed-in') return !!user;
  return hasCapability(user, access);
}

/** Role labels that currently hold a capability, for friendly messages. */
export function rolesWith(capability) {
  const matrix = getMatrix();
  return ROLE_KEYS.filter((r) => matrix[r].includes(capability)).map((r) => ROLES[r].label);
}

export function homeRoute(role) {
  return `${role}/dashboard`;
}
