/**
 * Group plan voting ("Friday night plan").
 * DEVELOPMENT: votes are kept on this device. BACKEND TODO: plans + votes API.
 */
import { storage } from '../core/storage.js';
import { GROUP_PLAN } from '../data/plan.js';

const KEY = 'plan';

function state() {
  const saved = storage.get(KEY);
  if (saved && saved.votes) return saved;
  return { votes: { ...GROUP_PLAN.startingVotes }, myVote: null };
}

export function getPlan() {
  const { votes, myVote } = state();
  return { name: GROUP_PLAN.name, members: GROUP_PLAN.members, votes, myVote };
}

/** Cast (or move) the visitor's vote. Returns false if it was already on this event. */
export function vote(eventId) {
  const id = Number(eventId);
  const current = state();
  if (current.myVote === id) return false;
  const votes = { ...current.votes };
  if (current.myVote !== null && votes[current.myVote]) votes[current.myVote] -= 1;
  votes[id] = (votes[id] || 0) + 1;
  storage.set(KEY, { votes, myVote: id });
  return true;
}

export function votesFor(eventId) {
  return state().votes[Number(eventId)] || 0;
}
