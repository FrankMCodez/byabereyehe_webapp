/**
 * Group plans: pick a date, invite friends, shortlist events and vote.
 * Each member has one vote per plan. DEMO: stored on this device; invite links
 * open the plan for signed-in demo users only. BACKEND TODO: plans API.
 */
import { storage } from '../core/storage.js';
import { PLAN_SEED } from '../data/plans.js';
import { notify } from './notifications.js';

const KEY = 'plans';

function all() {
  const saved = storage.get(KEY);
  return Array.isArray(saved) ? saved : PLAN_SEED.map((p) => ({ ...p, votes: { ...p.votes }, eventIds: [...p.eventIds], members: [...p.members] }));
}

function saveAll(list) {
  storage.set(KEY, list);
}

function update(id, fn) {
  const list = all();
  const plan = list.find((p) => p.id === id);
  if (!plan) throw new Error('That plan no longer exists.');
  const next = fn({ ...plan, votes: { ...plan.votes }, eventIds: [...plan.eventIds] });
  saveAll(list.map((p) => (p.id === id ? next : p)));
  return next;
}

export async function listPlans(userId) {
  return all().filter((p) => p.ownerId === userId).sort((a, b) => a.date.localeCompare(b.date));
}

export async function getPlan(id) {
  return all().find((p) => p.id === id) || null;
}

export async function createPlan(user, { name, date, members }) {
  const plan = {
    id: `plan-${Date.now().toString(36)}`,
    ownerId: user.id,
    name: name.trim(),
    date,
    members: String(members || '').split(',').map((m) => m.trim()).filter(Boolean).slice(0, 12),
    eventIds: [],
    votes: {},
    createdAt: new Date().toISOString(),
  };
  saveAll([...all(), plan]);
  notify({ to: user.id, type: 'info', title: `Plan created: ${plan.name}`, body: 'Add events, then share the invite link so friends can vote.' });
  return plan;
}

export async function deletePlan(id) {
  saveAll(all().filter((p) => p.id !== id));
}

export async function addEventToPlan(id, eventId) {
  return update(id, (p) => ({ ...p, eventIds: p.eventIds.includes(Number(eventId)) ? p.eventIds : [...p.eventIds, Number(eventId)] }));
}

export async function removeEventFromPlan(id, eventId) {
  return update(id, (p) => {
    const votes = Object.fromEntries(Object.entries(p.votes).filter(([, e]) => e !== Number(eventId)));
    return { ...p, eventIds: p.eventIds.filter((e) => e !== Number(eventId)), votes };
  });
}

/** One vote per member; voting again moves it. Returns false if unchanged. */
export async function voteInPlan(id, voterName, eventId) {
  let changed = true;
  update(id, (p) => {
    if (p.votes[voterName] === Number(eventId)) { changed = false; return p; }
    return { ...p, votes: { ...p.votes, [voterName]: Number(eventId) } };
  });
  return changed;
}

export function tally(plan) {
  const counts = Object.fromEntries(plan.eventIds.map((e) => [e, 0]));
  Object.values(plan.votes).forEach((e) => { if (e in counts) counts[e] += 1; });
  return counts;
}
