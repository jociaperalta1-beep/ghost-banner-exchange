// Ghost Banner Exchange — credit ledger logic
// Pure functions only. No DOM, no localStorage, no side effects.

import { uid } from '../lib/uid.js';

/**
 * Computes the credit balance for a given siteId by reducing the full ledger.
 * Balance may be negative if the raw ledger produces it, but `weightForSite`
 * floors it at 1.
 *
 * @param {Array<{siteId:string, type:'earn'|'spend', amount:number}>} ledger
 * @param {string} siteId
 * @returns {number}
 */
export function getBalance(ledger, siteId) {
  return ledger
    .filter(e => e.siteId === siteId)
    .reduce((sum, e) => e.type === 'earn' ? sum + e.amount : sum - e.amount, 0);
}

/**
 * Returns a new ledger array with the given entry appended.
 * Does NOT mutate the input array.
 *
 * @param {Array}  ledger
 * @param {{ siteId: string, type: 'earn'|'spend', amount: number, reason: string }} opts
 * @returns {Array}
 */
export function appendEntry(ledger, { siteId, type, amount, reason }) {
  const entry = {
    entryId: uid(),
    siteId,
    type,
    amount,
    reason,
    ts: Date.now(),
  };
  return [...ledger, entry];
}

/**
 * Returns the rotation weight for a site: max(1, balance).
 * Guarantees every active member has at least weight 1.
 *
 * @param {Array}  ledger
 * @param {string} siteId
 * @returns {number}
 */
export function weightForSite(ledger, siteId) {
  return Math.max(1, getBalance(ledger, siteId));
}
