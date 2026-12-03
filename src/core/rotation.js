// Ghost Banner Exchange — rotation engine
// Pure function. No DOM, no localStorage, no side effects.

import { getBalance, appendEntry } from './ledger.js';

/**
 * Selects a banner to display for `requestingSiteId` using weighted random selection.
 *
 * Rules:
 *  - Only active members with at least one banner are candidates.
 *  - The requesting site's own banners are excluded.
 *  - Weight = max(1, creditBalance) so every member has nonzero probability.
 *  - Both a spend (requester) and earn (winner) ledger entry are appended atomically.
 *  - If no candidates exist, returns { banner: null, updatedLedger: ledger }.
 *
 * @param {import('./schema.js').Member[]}       members
 * @param {import('./schema.js').Banner[]}       banners
 * @param {import('./schema.js').LedgerEntry[]}  ledger
 * @param {string}                               requestingSiteId
 * @returns {{ banner: import('./schema.js').Banner|null, updatedLedger: import('./schema.js').LedgerEntry[] }}
 */
export function selectBanner(members, banners, ledger, requestingSiteId) {
  // 1. Build candidate pool: active members with banners, excluding requester
  const candidates = members.filter(m =>
    m.active &&
    m.siteId !== requestingSiteId &&
    banners.some(b => b.siteId === m.siteId)
  );

  // 2. No candidates — return null banner, ledger unchanged
  if (candidates.length === 0) {
    return { banner: null, updatedLedger: ledger };
  }

  // 3. Compute weights: max(1, balance) for each candidate
  const weights = candidates.map(m => Math.max(1, getBalance(ledger, m.siteId)));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  // 4. Weighted linear scan selection
  let rand = Math.random() * totalWeight;
  let selectedMember = candidates[candidates.length - 1]; // safe fallback
  for (let i = 0; i < candidates.length; i++) {
    rand -= weights[i];
    if (rand <= 0) {
      selectedMember = candidates[i];
      break;
    }
  }

  // 5. Pick a random banner from the selected member
  const memberBanners = banners.filter(b => b.siteId === selectedMember.siteId);
  const banner = memberBanners[Math.floor(Math.random() * memberBanners.length)];

  // 6. Update ledger atomically (pure — returns new arrays, no mutation)
  let newLedger = appendEntry(ledger, {
    siteId: requestingSiteId,
    type:   'spend',
    amount: 1,
    reason: 'impression_served',
  });
  newLedger = appendEntry(newLedger, {
    siteId: selectedMember.siteId,
    type:   'earn',
    amount: 1,
    reason: 'impression_received',
  });

  return { banner, updatedLedger: newLedger };
}
