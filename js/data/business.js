/**
 * DEMO business-owner data: one made-up venue run by the demo owner, with its
 * tables, opening hours, reviews, an offer and an earnings history.
 * Nothing here is a real business. Every screen that shows it says "Demo".
 */

export const DAYS = Object.freeze([
  { key: 'mon', label: 'Mon' }, { key: 'tue', label: 'Tue' }, { key: 'wed', label: 'Wed' },
  { key: 'thu', label: 'Thu' }, { key: 'fri', label: 'Fri' }, { key: 'sat', label: 'Sat' }, { key: 'sun', label: 'Sun' },
]);

const evenings = (open, close) => ({ open, close, closed: false });

export const DEMO_VENUES = Object.freeze([
  {
    id: 'demo-rooftop',
    name: 'Demo Rooftop Lounge',
    short: 'Demo Rooftop',
    category: 'Lounge · Dining',
    area: 'Kacyiru, Kigali',
    areaKey: 'Kacyiru',
    handles: 'Demo listing',
    about: 'A made-up rooftop lounge used to demo the Business owner tools: table requests, offers, reviews and hosted events.',
    lat: -1.9372, lng: 30.0771,
    demo: true,
    ownerId: 'u-business',
    status: 'live',
    capacity: 120,
    avgSpend: 15000,
    photos: [],
    hours: {
      mon: { open: '', close: '', closed: true },
      tue: evenings('17:00', '23:00'), wed: evenings('17:00', '23:00'), thu: evenings('17:00', '00:00'),
      fri: evenings('17:00', '02:00'), sat: evenings('15:00', '02:00'), sun: evenings('12:00', '22:00'),
    },
    tables: [
      { id: 'tb-1', name: 'Rooftop high table', seats: 4, count: 6 },
      { id: 'tb-2', name: 'Lounge sofa', seats: 6, count: 4 },
      { id: 'tb-3', name: 'VIP booth', seats: 10, count: 2 },
    ],
  },
]);

export const DEMO_REVIEWS = Object.freeze([
  { id: 'rv-1', venueId: 'demo-rooftop', author: 'Aline M.', rating: 5, date: '2026-12-14', text: 'Great view of the city at sunset and the staff kept our table ready even though we were late.', reply: '', demo: true },
  { id: 'rv-2', venueId: 'demo-rooftop', author: 'Eric N.', rating: 4, date: '2026-12-08', text: 'Good music on Friday. Drinks took a while when it got busy.', reply: 'Thanks Eric — we have added a second bar for weekends.', demo: true },
  { id: 'rv-3', venueId: 'demo-rooftop', author: 'Grace U.', rating: 3, date: '2026-11-29', text: 'Nice place, but the booth we booked was given to another group for the first half hour.', reply: '', demo: true },
  { id: 'rv-4', venueId: 'demo-rooftop', author: 'Kevin H.', rating: 4, date: '2026-11-22', text: 'Brunch on Sunday was relaxed and good value.', reply: '', demo: true },
]);

export const DEMO_OFFERS = Object.freeze([
  { id: 'of-1', venueId: 'demo-rooftop', ownerId: 'u-business', title: 'Sundowner hour', details: 'Two cocktails for the price of one, 17:00–19:00.', days: ['fri', 'sat'], validUntil: '2027-01-31', active: true, demo: true },
]);

/** Weekly earnings history for the demo owner (made-up figures). */
export const DEMO_BUSINESS_EARNINGS = Object.freeze([
  { week: '2026-11-09', bookings: 31, amount: 465000 },
  { week: '2026-11-16', bookings: 36, amount: 540000 },
  { week: '2026-11-23', bookings: 29, amount: 435000 },
  { week: '2026-11-30', bookings: 42, amount: 630000 },
  { week: '2026-12-07', bookings: 47, amount: 705000 },
  { week: '2026-12-14', bookings: 55, amount: 825000 },
]);

export const STAFF_ROLES = Object.freeze([
  { value: 'door', label: 'Door & check-in', permissions: ['checkin'] },
  { value: 'bookings', label: 'Bookings manager', permissions: ['checkin', 'bookings'] },
  { value: 'manager', label: 'Venue manager', permissions: ['checkin', 'bookings', 'offers', 'reviews'] },
]);

export const STAFF_PERMISSIONS = Object.freeze({
  checkin: 'Check guests in',
  bookings: 'Accept and decline table requests',
  offers: 'Create offers',
  reviews: 'Reply to reviews',
  earnings: 'See earnings',
});
