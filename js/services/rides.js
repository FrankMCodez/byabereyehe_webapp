/**
 * Ride Me Home service.
 *
 * DEVELOPMENT: fares are estimated locally and drivers come from a fixed pool.
 * BACKEND TODO: fare quotes from the pricing API, dispatch over WebSockets,
 * live trip sharing and SOS escalation to contacts and operations.
 */
import { RIDE_TYPES, DRIVERS } from '../data/rides.js';
import { storage } from '../core/storage.js';

export function rideType(value) {
  return RIDE_TYPES.find((t) => t.value === value) || RIDE_TYPES[0];
}

/** Placeholder estimate: base fare + a small distance stand-in. */
export function estimateFare(typeValue, from, to) {
  const type = rideType(typeValue);
  const distanceStandIn = (String(from).trim().length + String(to).trim().length) % 7;
  return type.baseFare + distanceStandIn * 500;
}

export async function requestDriver({ type, from, to, car }) {
  if (!String(from).trim() || !String(to).trim()) throw new Error('Enter a pickup point and a destination.');
  const t = rideType(type);
  if (!t.available) throw new Error(`${t.label.split(' — ')[0]} isn't available yet.`);
  const pool = DRIVERS.filter((d) => (type === 'cab' ? d.service === 'Private cab' : d.service !== 'Private cab'));
  const driver = pool[Math.floor(Math.random() * pool.length)];
  const trip = {
    id: `TRIP-${Date.now().toString(36).toUpperCase()}`,
    type,
    from,
    to,
    car,
    fare: estimateFare(type, from, to),
    driver,
    status: 'driver-assigned',
    rating: null,
    createdAt: new Date().toISOString(),
  };
  storage.set('currentTrip', trip);
  return trip;
}

export function currentTrip() {
  return storage.get('currentTrip');
}

export function updateTrip(changes) {
  const trip = currentTrip();
  if (!trip) return null;
  const next = { ...trip, ...changes };
  storage.set('currentTrip', next);
  return next;
}

export function clearTrip() {
  storage.remove('currentTrip');
}
