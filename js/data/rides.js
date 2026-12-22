/**
 * Ride Me Home options and DEMO fleet data. Drivers and car providers are the
 * demo accounts in data/users.js; cars and plates below are placeholders.
 */
export const RIDE_TYPES = Object.freeze([
  { value: 'driver', label: 'Night driver (Umusare) — drives my car', short: 'Night driver', baseFare: 8500, flag: 'rideMeHome' },
  { value: 'cab', label: "Private cab — provider's car and driver", short: 'Private cab', baseFare: 12000, flag: 'rideMeHome' },
  { value: 'shared', label: 'Shared ride — same direction', short: 'Shared ride', baseFare: 4000, flag: 'sharedRides' },
]);

export const SAFETY_FEATURES = Object.freeze(['ID verified', 'Licence checked', 'Insured', 'SOS', 'Live trip sharing']);

/** Demo cars for the demo car provider (plates are placeholders). */
export const DEMO_CARS = Object.freeze([
  { id: 'car-1', providerId: 'u-provider', model: 'Toyota Corolla', seats: 4, plate: 'RAX 000 A (demo)' },
]);

/** Simulated minutes until the driver arrives after accepting. */
export const DEMO_ETA_MINUTES = 8;
