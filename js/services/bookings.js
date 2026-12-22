/**
 * Bookings service.
 *
 * DEVELOPMENT: bookings are stored on this device and no payment is taken.
 * BACKEND TODO: POST /bookings, then start the MoMo / Airtel Money payment
 * request and update `status` from the payment callback.
 */
import { storage } from '../core/storage.js';
import { todayISO } from '../core/format.js';

const KEY = 'bookings';

export const BOOKING_TYPES = Object.freeze(['Ticket × 2 people', 'Table for 4', 'Table for 6 + bottle service (ask venue)']);
export const PAYMENT_METHODS = Object.freeze(['MTN MoMo', 'Airtel Money']);

function all() {
  const list = storage.get(KEY, []);
  return Array.isArray(list) ? list : [];
}

function makeReference() {
  const date = todayISO().slice(2).replace(/-/g, '');
  const code = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BYB-${date}-${code}`;
}

export async function createBooking({ eventId, type, payment, phone }) {
  if (!BOOKING_TYPES.includes(type)) throw new Error('Choose what you are booking.');
  if (!PAYMENT_METHODS.includes(payment)) throw new Error('Choose a payment method.');
  const digits = String(phone || '').replace(/\D/g, '');
  if (!/^(?:250|0)?7\d{8}$/.test(digits)) throw new Error('Enter a Rwandan mobile number, e.g. 078 123 4567.');

  const booking = {
    reference: makeReference(),
    eventId: Number(eventId),
    type,
    payment,
    phone: digits.slice(-9),
    status: 'awaiting-payment',
    createdAt: new Date().toISOString(),
  };
  storage.set(KEY, [booking, ...all()]);
  return booking;
}

export async function listBookings() {
  return all();
}

export async function cancelBooking(reference) {
  storage.set(KEY, all().map((b) => (b.reference === reference ? { ...b, status: 'cancelled' } : b)));
}

export function activeBookingCount() {
  return all().filter((b) => b.status !== 'cancelled').length;
}

export const STATUS_LABELS = Object.freeze({
  'awaiting-payment': 'Awaiting payment',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
});
