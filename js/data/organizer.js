/**
 * DEMO organizer data: events run by the demo organizer (Umutoni Events) and a
 * discount code. These are made up for the demo; they show a "Demo listing"
 * badge everywhere, never a real source.
 */
export const DEMO_ORGANIZER_EVENTS = Object.freeze([
  {
    id: 1001,
    ownerId: 'u-organizer',
    status: 'live',
    title: 'Rooftop Acoustic Night',
    category: 'Live Music',
    venueId: 'demo-rooftop',
    venueName: '',
    area: 'Kacyiru, Kigali',
    date: '2026-12-27',
    startTime: '19:00',
    endTime: '23:00',
    description: 'An evening of acoustic sets on the rooftop: three local acts, candle-lit tables and a late kitchen. A demo event used to show ticket sales and check-in.',
    ticketTypes: [
      { id: 'tt-1', name: 'Regular', price: 10000, qty: 80 },
      { id: 'tt-2', name: 'VIP (front tables)', price: 25000, qty: 20 },
    ],
    tablePackages: [
      { id: 'tp-1', name: 'Table for 4 with a bottle', price: 120000, guests: 4, qty: 5 },
    ],
    hostStatus: 'accepted',
    createdAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: 1002,
    ownerId: 'u-organizer',
    status: 'draft',
    title: "New Year's Day Brunch Social",
    category: 'Dining',
    venueId: null,
    venueName: 'Garden venue (to be confirmed)',
    area: 'Kimihurura',
    date: '2027-01-01',
    startTime: '11:00',
    endTime: '16:00',
    description: 'A slow brunch to start the year, with a DJ and games for the kids. Still a draft.',
    ticketTypes: [{ id: 'tt-1', name: 'Early bird', price: 8000, qty: 50 }],
    tablePackages: [],
    hostStatus: '',
    createdAt: '2026-12-18T09:00:00.000Z',
  },
  {
    id: 1003,
    ownerId: 'u-organizer',
    status: 'live',
    title: 'November Acoustic Session',
    category: 'Live Music',
    venueId: 'demo-rooftop',
    venueName: '',
    area: 'Kacyiru, Kigali',
    date: '2026-11-21',
    startTime: '19:00',
    endTime: '23:00',
    description: 'The first acoustic session on the rooftop. A demo past event with demo sales figures.',
    ticketTypes: [{ id: 'tt-1', name: 'Regular', price: 10000, qty: 80 }],
    tablePackages: [],
    hostStatus: 'accepted',
    demoSales: { tickets: 64, gross: 640000 },
    createdAt: '2026-11-01T09:00:00.000Z',
  },
]);

export const DEMO_DISCOUNT_CODES = Object.freeze([
  { id: 'dc-1', ownerId: 'u-organizer', code: 'ROOFTOP10', percent: 10, eventId: 1001, maxUses: 50, uses: 0, active: true },
]);

/** First id for organizer-created events (seed listings use 1–999). */
export const FIRST_ORGANIZER_EVENT_ID = 1100;
