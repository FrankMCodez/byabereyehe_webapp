/**
 * DEMO group plan seed for the demo General user. Friends are fictional.
 */
export const PLAN_SEED = Object.freeze([
  {
    id: 'plan-boxing-day',
    ownerId: 'u-user',
    name: 'Boxing Day night out',
    date: '2026-12-26',
    members: ['Isabelle', 'Kevin', 'Aline'],
    eventIds: [10, 12, 13],
    votes: { Isabelle: 10, Kevin: 12, Aline: 10 },
    createdAt: '2026-12-20T18:00:00.000Z',
  },
]);
