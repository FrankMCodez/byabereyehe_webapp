/** Event categories, in display order. */
export const CATEGORIES = Object.freeze(['Nightlife', 'Dining', 'Live Music', 'Family', 'Culture', 'Fashion', 'Market']);

/** Budget filter options used on the Events page. */
export const BUDGETS = Object.freeze([
  { value: 'all', label: 'Any budget' },
  { value: 'free', label: 'Free' },
  { value: 'under15', label: 'Under RWF 15,000', test: (p) => p !== null && p < 15000 },
  { value: 'mid', label: 'RWF 15,000 – 40,000', test: (p) => p !== null && p >= 15000 && p <= 40000 },
  { value: 'high', label: 'RWF 40,000+', test: (p) => p !== null && p > 40000 },
  { value: 'tbc', label: 'Price on source', test: (p) => p === null },
]);
