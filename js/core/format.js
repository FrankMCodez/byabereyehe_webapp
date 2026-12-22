/**
 * Formatting and date helpers. Dates are ISO strings ('YYYY-MM-DD') in Kigali time.
 */
import { APP } from '../config.js';

export function money(amount) {
  if (amount === null || amount === undefined) return '';
  return `${APP.currency} ${Number(amount).toLocaleString('en-US')}`;
}

/** Today's date in Kigali as 'YYYY-MM-DD' (or APP.today when pinned for testing). */
export function todayISO() {
  if (APP.today) return APP.today;
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP.timeZone }).format(new Date());
}

function parse(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(iso, days) {
  const date = parse(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** 'Thu 24 Dec' */
export function shortDate(iso) {
  return parse(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** The coming (or current) Friday–Sunday as { start, end }. */
export function weekendRange(fromISO = todayISO()) {
  const day = parse(fromISO).getUTCDay(); // 0 Sun … 6 Sat
  if (day === 0) return { start: addDays(fromISO, -2), end: fromISO };
  if (day === 6) return { start: addDays(fromISO, -1), end: addDays(fromISO, 1) };
  const toFriday = (5 - day + 7) % 7;
  const start = addDays(fromISO, toFriday);
  return { start, end: addDays(start, 2) };
}

/** True when two date ranges overlap (inclusive). */
export function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && bStart <= aEnd;
}

export function plural(count, word, many = `${word}s`) {
  return `${count} ${count === 1 ? word : many}`;
}

/** '5 min ago', '3 h ago', '2 days ago' */
export function timeAgo(iso) {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`;
  const days = Math.floor(seconds / 86400);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}
