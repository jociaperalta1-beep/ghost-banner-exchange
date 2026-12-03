// Ghost Banner Exchange — rotation engine
// Pure function. No DOM, no localStorage, no side effects.

import { getBalance, appendEntry } from './ledger.js';

/**
 * Selects a banner to display for `requestingSiteId` using weighted random selection.
 *
 * Corrected credit flow (classic 1:1 exchange):
 *   - The HOST SITE (requester) earns +1 credit (reason "banner_displayed").
 *   - The BANNER OWNER spends 1 credit (reason "banner_shown_elsewhere") — only if balance > 0.
 *
 * Candidate eligibility:
 *   - Primary pool: active members with banners and balance >= 1; weight = balance.
 *   - Fallback (all-broke network): all active members with banners (excl. requester) at weight 1.
 *   - Requester's own banners are always excluded.
 *   - If no candidates exist at all, returns { banner: null, updatedLedger: ledger }.
 *
 * @param {import('./schema.js').Member[]}       members
 * @param {import('./schema.js').Banner[]}       banners
 * @param {import('./schema.js').LedgerEntry[]}  ledger
 * @param {string}                               requestingSiteId
 * @returns {{ banner: import('./schema.js').Banner|null, updatedLedger: import('./schema.js').LedgerEntry[] }}
 */
export function selectBanner(members, banners, ledger, requestingSiteId) {
  // 1. Build base pool: active members with at least one banner, excluding requester
  const pool = members.filter(m =>
    m.active &&
    m.siteId !== requestingSiteId &&
    banners.some(b => b.siteId === m.siteId)
  );

  // 2. No candidates — return null banner, ledger unchanged
  if (pool.length === 0) {
    return { banner: null, updatedLedger: ledger };
  }

  // 3. Primary candidate pool: members with balance >= 1; weight = balance
  let candidates = pool.filter(m => getBalance(ledger, m.siteId) >= 1);
  let weights    = candidates.map(m => getBalance(ledger, m.siteId));

  // 4. Fallback: if no one has credits, use all pool members at weight 1
  if (candidates.length === 0) {
    candidates = pool;
    weights    = candidates.map(() => 1);
  }

  const totalWeight = weights.reduce((a, b) => a + b, 0);

  // 5. Weighted linear scan selection
  let rand = Math.random() * totalWeight;
  let selectedMember = candidates[candidates.length - 1]; // safe fallback
  for (let i = 0; i < candidates.length; i++) {
    rand -= weights[i];
    if (rand <= 0) {
      selectedMember = candidates[i];
      break;
    }
  }

  // 6. Pick a random banner from the selected member
  const memberBanners = banners.filter(b => b.siteId === selectedMember.siteId);
  const banner = memberBanners[Math.floor(Math.random() * memberBanners.length)];

  // 7. Update ledger atomically (pure — returns new arrays, no mutation)
  //    Host earns +1; owner spends 1 (skipped if owner balance is already 0)
  let newLedger = appendEntry(ledger, {
    siteId: requestingSiteId,
    type:   'earn',
    amount: 1,
    reason: 'banner_displayed',
  });

  const ownerBalance = getBalance(newLedger, selectedMember.siteId);
  if (ownerBalance > 0) {
    newLedger = appendEntry(newLedger, {
      siteId: selectedMember.siteId,
      type:   'spend',
      amount: 1,
      reason: 'banner_shown_elsewhere',
    });
  }

  return { banner, updatedLedger: newLedger };
}
