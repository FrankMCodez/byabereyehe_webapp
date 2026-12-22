/**
 * Ride Me Home options and the driver pool used until dispatch is live.
 */
export const RIDE_TYPES = Object.freeze([
  { value: 'driver', label: 'Night driver (Abasare) — in my car', baseFare: 8500, available: true },
  { value: 'cab', label: "Private cab — driver's car", baseFare: 12000, available: true },
  { value: 'shared', label: 'Shared ride — coming later', baseFare: 4000, available: false },
]);

export const DRIVERS = Object.freeze([
  { id: 'd1', name: 'Jean-Marie', initials: 'JM', service: 'Abasare Night Driver', rating: 4.9, trips: 320, etaMinutes: 8 },
  { id: 'd2', name: 'Claudine', initials: 'CU', service: 'Abasare Night Driver', rating: 4.8, trips: 210, etaMinutes: 11 },
  { id: 'd3', name: 'Eric', initials: 'EN', service: 'Private cab', rating: 4.7, trips: 540, etaMinutes: 6 },
]);

export const SAFETY_FEATURES = Object.freeze(['ID verified', 'Licence checked', 'Insured', 'SOS', 'Live trip sharing']);
