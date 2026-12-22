/**
 * Roles and page access. Until real sign-in exists, the role comes from the
 * development role switcher in the header. When the backend arrives, the
 * server decides the role; this module keeps the same API.
 */
export const ROLES = Object.freeze([
  'General user',
  'Business owner',
  'Event organizer',
  'Night driver (Abasare)',
  'Private cab provider',
  'System admin',
  'Super admin',
]);

export const DEFAULT_ROLE = 'General user';

const ACCESS = Object.freeze({
  public: ROLES,
  partner: ['Business owner', 'Event organizer', 'Super admin'],
  admin: ['System admin', 'Super admin'],
});

export function canAccess(access, role) {
  return (ACCESS[access] || []).includes(role);
}

export function rolesFor(access) {
  return ACCESS[access] || [];
}
