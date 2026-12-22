/**
 * Admin console seed data (replace with the moderation/verification API).
 */
export const VERIFICATION_QUEUE = Object.freeze([
  { id: 'q1', type: 'venue', title: 'New venue: Atelier du Vin — schedule update' },
  { id: 'q2', type: 'driver', title: 'Driver application: ID + licence check' },
  { id: 'q3', type: 'report', title: 'Event report: check listing accuracy' },
]);

export const ADMIN_STATS = Object.freeze({
  pendingDrivers: 5,
  reportsToday: 2,
  paymentsToReconcile: 18,
});
