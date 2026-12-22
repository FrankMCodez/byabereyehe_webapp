/**
 * Platform defaults (DEMO). The Super Admin can change these in System
 * settings / Finances (step 6); services read them through services/platform.js.
 */
export const PLATFORM_DEFAULTS = Object.freeze({
  commissions: {
    ticketingFee: 5,        // % added to paid tickets at checkout
    rideCommission: 15,     // % of each completed ride fare kept by the platform
    sponsoredEvent: 20000,  // RWF per sponsored listing
    premiumProfile: 30000,  // RWF per month
  },
  flags: {
    rideMeHome: true,       // Ride Me Home (night drivers + private cabs)
    sharedRides: false,     // same-direction shared rides (needs regulatory approval)
    ticketing: true,        // paid ticket checkout
    demoDispatch: true,     // auto-assign the demo driver until drivers accept trips themselves (step 4)
  },
});
