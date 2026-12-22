/**
 * Ride Me Home trips.
 *
 * Lifecycle: searching → assigned → on-trip → completed   (or cancelled)
 *  - a General user requests a trip (one active trip at a time)
 *  - DEMO DISPATCH: until drivers accept trips themselves (step 4), the demo
 *    night driver / car provider account is assigned automatically
 *  - both sides can rate each other after the trip; SOS alerts go to admins
 *
 * BACKEND TODO: pricing API, dispatch over WebSockets, live location, SOS escalation.
 */
import { storage } from '../core/storage.js';
import { hasCapability } from '../core/access.js';
import { RIDE_TYPES, DEMO_CARS, DEMO_ETA_MINUTES } from '../data/rides.js';
import { getConfig } from './platform.js';
import { usersWithRole, getUser } from './users.js';
import { notify } from './notifications.js';
import { addTransaction, defaultMethod } from './wallet.js';
import { logAction } from './audit.js';

const KEY = 'trips';
export const ACTIVE_TRIP = Object.freeze(['searching', 'assigned', 'on-trip']);
export const TRIP_LABELS = Object.freeze({
  searching: 'Finding a driver', assigned: 'Driver on the way', 'on-trip': 'On the way home', completed: 'Completed', cancelled: 'Cancelled',
});

function all() {
  const list = storage.get(KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveAll(list) {
  storage.set(KEY, list);
}

function patch(id, changes, status) {
  const list = all();
  const trip = list.find((t) => t.id === id);
  if (!trip) throw new Error('Trip not found.');
  const next = { ...trip, ...changes };
  if (status) { next.status = status; next.history = [...(trip.history || []), { status, at: new Date().toISOString() }]; }
  saveAll(list.map((t) => (t.id === id ? next : t)));
  return next;
}

export function rideTypes() {
  const { flags } = getConfig();
  return RIDE_TYPES.map((t) => ({ ...t, available: !!flags[t.flag] }));
}

export function rideType(value) {
  return rideTypes().find((t) => t.value === value) || rideTypes()[0];
}

/** Placeholder estimate: base fare + a small distance stand-in (until the pricing API). */
export function estimateFare(typeValue, from, to) {
  const type = rideType(typeValue);
  const distanceStandIn = (String(from).trim().length + String(to).trim().length) % 7;
  return type.baseFare + distanceStandIn * 500;
}

export async function requestRide(user, { type, from, to, car = '' }) {
  if (!user) throw new Error('Sign in to request a ride.');
  if (!hasCapability(user, 'rides.request')) throw new Error('Rides are requested from a General user account.');
  if (!getConfig().flags.rideMeHome) throw new Error('Ride Me Home is switched off right now.');
  const t = rideType(type);
  if (!t.available) throw new Error(`${t.short} isn't available yet.`);
  if (!String(from).trim() || !String(to).trim()) throw new Error('Enter a pickup point and a destination.');
  if (type === 'driver' && !String(car).trim()) throw new Error('Tell your driver which car they will drive.');
  if (activeTripFor(user.id)) throw new Error('You already have a trip in progress.');

  const now = new Date().toISOString();
  const trip = {
    id: `TRIP-${Date.now().toString(36).toUpperCase()}`,
    userId: user.id, userName: user.name,
    type, from: from.trim(), to: to.trim(), car: car.trim(),
    fare: estimateFare(type, from, to),
    status: 'searching', history: [{ status: 'searching', at: now }],
    createdAt: now,
  };
  saveAll([trip, ...all()]);
  notify({ to: type === 'cab' ? 'role:provider' : 'role:driver', type: 'ride', title: 'New ride request', body: `${trip.from} → ${trip.to} · RWF ${trip.fare.toLocaleString('en-US')}` });
  return trip;
}

/** DEMO: assign the demo driver / provider when nobody accepts (step 4 replaces this). */
export async function demoDispatch(tripId) {
  const trip = all().find((t) => t.id === tripId);
  if (!trip || trip.status !== 'searching' || !getConfig().flags.demoDispatch) return trip;
  const role = trip.type === 'cab' ? 'provider' : 'driver';
  const driver = usersWithRole(role)[0];
  if (!driver) return trip;
  const car = trip.type === 'cab' ? DEMO_CARS.find((c) => c.providerId === driver.id) : null;
  const next = patch(tripId, {
    driverId: driver.id, driverName: driver.name,
    vehicle: car ? `${car.model} · ${car.plate}` : trip.car,
    etaMinutes: DEMO_ETA_MINUTES, assignedAt: new Date().toISOString(), demoDispatched: true,
  }, 'assigned');
  notify({ to: trip.userId, type: 'ride', title: 'Driver assigned', body: `${driver.name} is on the way · about ${DEMO_ETA_MINUTES} min (demo dispatch).` });
  notify({ to: driver.id, type: 'ride', title: 'Trip assigned to you', body: `${trip.from} → ${trip.to} for ${trip.userName} (demo dispatch).` });
  return next;
}

export async function startTrip(tripId) {
  return patch(tripId, { startedAt: new Date().toISOString() }, 'on-trip');
}

export async function completeTrip(tripId) {
  const trip = all().find((t) => t.id === tripId);
  if (!trip || !['assigned', 'on-trip'].includes(trip.status)) throw new Error('This trip is not in progress.');
  const commission = Math.round((trip.fare * getConfig().commissions.rideCommission) / 100);
  const method = defaultMethod(trip.userId);
  const done = patch(tripId, { completedAt: new Date().toISOString(), commission, driverEarning: trip.fare - commission }, 'completed');
  addTransaction(trip.userId, { type: 'ride', amount: trip.fare, methodId: method ? method.id : null, reference: trip.id, description: `Ride · ${trip.from} → ${trip.to}` });
  if (trip.driverId) notify({ to: trip.driverId, type: 'ride', title: 'Trip completed', body: `You earned RWF ${done.driverEarning.toLocaleString('en-US')} (demo).` });
  return done;
}

export async function cancelTrip(user, tripId) {
  const trip = all().find((t) => t.id === tripId);
  if (!trip || trip.userId !== user.id) throw new Error('Trip not found.');
  if (!['searching', 'assigned'].includes(trip.status)) throw new Error('This trip can no longer be cancelled.');
  const next = patch(tripId, { cancelledAt: new Date().toISOString() }, 'cancelled');
  if (trip.driverId) notify({ to: trip.driverId, type: 'warning', title: 'Trip cancelled by customer', body: `${trip.from} → ${trip.to}` });
  return next;
}

export async function rateTrip(tripId, { by, stars, comment = '' }) {
  const value = Number(stars);
  if (!(value >= 1 && value <= 5)) throw new Error('Choose 1 to 5 stars.');
  const trip = all().find((t) => t.id === tripId);
  if (!trip || trip.status !== 'completed') throw new Error('You can rate a trip once it is completed.');
  const side = by === 'driver' ? { driverRating: value, driverComment: comment } : { userRating: value, userComment: comment };
  const next = patch(tripId, side);
  const to = by === 'driver' ? trip.userId : trip.driverId;
  if (to) notify({ to, type: 'ride', title: `New ${value}★ rating`, body: comment || `For your trip ${trip.from} → ${trip.to}` });
  return next;
}

export async function sendSOS(user, tripId) {
  const trip = all().find((t) => t.id === tripId);
  if (!trip) throw new Error('Trip not found.');
  const alerts = storage.get('sosAlerts', []) || [];
  const alert = { id: `sos-${Date.now().toString(36)}`, tripId, userId: user.id, userName: user.name, driverName: trip.driverName || '—', route: `${trip.from} → ${trip.to}`, at: new Date().toISOString(), status: 'open' };
  storage.set('sosAlerts', [alert, ...alerts]);
  notify({ to: 'role:admin', type: 'warning', title: '🚨 SOS alert', body: `${user.name} · ${alert.route} · driver ${alert.driverName}` });
  logAction(user, 'trip.sos', trip.id, alert.route);
  return alert;
}

export function activeTripFor(userId) {
  return all().find((t) => t.userId === userId && ACTIVE_TRIP.includes(t.status)) || null;
}

export async function listTrips({ userId = '', driverId = '' } = {}) {
  return all().filter((t) => (!userId || t.userId === userId) && (!driverId || t.driverId === driverId));
}

export async function getTrip(id) {
  return all().find((t) => t.id === id) || null;
}

/** Driver's public stats from completed trips (no invented ratings). */
export function driverStats(driverId) {
  const done = all().filter((t) => t.driverId === driverId && t.status === 'completed');
  const rated = done.filter((t) => t.userRating);
  const avg = rated.length ? rated.reduce((s, t) => s + t.userRating, 0) / rated.length : null;
  const user = getUser(driverId);
  return { trips: done.length, rating: avg ? avg.toFixed(1) : null, verified: !!(user && user.verified) };
}
