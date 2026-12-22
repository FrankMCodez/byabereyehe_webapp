/**
 * Wallet: a user's mobile-money payment methods and their transaction history.
 * DEMO: no money moves. BACKEND TODO: MoMo / Airtel Money collection API.
 */
import { storage } from '../core/storage.js';
import { WALLET_SEED, PAYMENT_PROVIDERS } from '../data/wallet.js';

const key = (userId) => `wallet:${userId}`;

function load(userId) {
  const saved = storage.get(key(userId));
  if (saved && Array.isArray(saved.methods)) return saved;
  return { methods: [...(WALLET_SEED[userId] || [])], transactions: [] };
}

function save(userId, wallet) {
  storage.set(key(userId), wallet);
}

const digits = (phone) => String(phone || '').replace(/\D/g, '').slice(-9);

export function methodLabel(method) {
  return method ? `${method.provider} ·· ${digits(method.phone).slice(-4)}` : '—';
}

export function listMethods(userId) {
  return load(userId).methods;
}

export function getMethod(userId, id) {
  return listMethods(userId).find((m) => m.id === id) || null;
}

export function defaultMethod(userId) {
  const methods = listMethods(userId);
  return methods.find((m) => m.isDefault) || methods[0] || null;
}

export async function addMethod(userId, { provider, phone, label }) {
  if (!PAYMENT_PROVIDERS.includes(provider)) throw new Error('Choose MTN MoMo or Airtel Money.');
  if (!/^7\d{8}$/.test(digits(phone))) throw new Error('Enter a Rwandan mobile number, e.g. 078 123 4567.');
  const wallet = load(userId);
  if (wallet.methods.some((m) => digits(m.phone) === digits(phone) && m.provider === provider)) throw new Error('That number is already in your wallet.');
  const method = { id: `pm-${Date.now().toString(36)}`, provider, phone: `0${digits(phone)}`, label: label || provider, isDefault: wallet.methods.length === 0 };
  wallet.methods.push(method);
  save(userId, wallet);
  return method;
}

export async function setDefaultMethod(userId, id) {
  const wallet = load(userId);
  wallet.methods = wallet.methods.map((m) => ({ ...m, isDefault: m.id === id }));
  save(userId, wallet);
}

export async function removeMethod(userId, id) {
  const wallet = load(userId);
  const removed = wallet.methods.find((m) => m.id === id);
  wallet.methods = wallet.methods.filter((m) => m.id !== id);
  if (removed && removed.isDefault && wallet.methods[0]) wallet.methods[0].isDefault = true;
  save(userId, wallet);
}

/** Record a payment (+), refund (−) or ride charge. Returns the transaction. */
export function addTransaction(userId, { type, amount, methodId, reference, description }) {
  const wallet = load(userId);
  const method = wallet.methods.find((m) => m.id === methodId);
  const tx = {
    id: `tx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    at: new Date().toISOString(),
    type, amount, reference, description,
    methodId: methodId || null,
    methodLabel: methodLabel(method),
    status: 'completed',
  };
  wallet.transactions = [tx, ...wallet.transactions];
  save(userId, wallet);
  return tx;
}

export async function listTransactions(userId) {
  return load(userId).transactions;
}
