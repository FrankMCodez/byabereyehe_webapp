/**
 * Business dashboard seed data (replace with the venue analytics API).
 */
export const BUSINESS = Object.freeze({
  venueId: 'pili-pili',
  kpis: [
    { label: 'Views this week', value: 4820 },
    { label: 'Saves', value: 312 },
    { label: 'Table requests', value: 48 },
    { label: 'Tickets sold', value: 126 },
  ],
  weeklyReach: [
    { day: 'Mon', percent: 35 },
    { day: 'Wed', percent: 62 },
    { day: 'Fri', percent: 92 },
    { day: 'Sat', percent: 100 },
  ],
  schedule: [
    { day: 'Wed', night: 'Why Not Wednesday' },
    { day: 'Fri', night: 'Epic Friday' },
    { day: 'Sat', night: 'Live band & dinner' },
  ],
});
