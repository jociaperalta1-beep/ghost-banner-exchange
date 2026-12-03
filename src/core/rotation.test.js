// Ghost Banner Exchange — rotation engine unit tests
// Run with: node --test src/core/

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { selectBanner } from './rotation.js';
import { appendEntry, getBalance } from './ledger.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeMember(siteId, active = true) {
  return { siteId, active, siteName: siteId, siteUrl: `https://${siteId}.ghost`, bannerIds: [] };
}

function makeBanner(bannerId, siteId) {
  return { bannerId, siteId, imageData: 'data:image/png;base64,ABC', width: 468, height: 60, createdAt: Date.now() };
}

function buildLedgerWithBalance(siteId, balance) {
  if (balance === 0) return [];
  if (balance > 0) {
    return appendEntry([], { siteId, type: 'earn', amount: balance, reason: 'test' });
  }
  // negative: earn 1, spend 1 + abs(balance)
  let l = appendEntry([], { siteId, type: 'earn', amount: 1, reason: 'test' });
  l = appendEntry(l, { siteId, type: 'spend', amount: 1 + Math.abs(balance), reason: 'test' });
  return l;
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('selectBanner', () => {
  test('own-banner exclusion — requester banners never returned', () => {
    const members = [makeMember('requester'), makeMember('other')];
    const banners = [
      makeBanner('b1', 'requester'),
      makeBanner('b2', 'other'),
    ];
    const ledger = [];

    for (let i = 0; i < 50; i++) {
      const { banner } = selectBanner(members, banners, ledger, 'requester');
      assert.ok(banner !== null, 'should return a banner');
      assert.notEqual(banner.siteId, 'requester', 'must not return requester own banner');
    }
  });

  test('single-member pool returns null banner and unchanged ledger', () => {
    const members = [makeMember('solo')];
    const banners = [makeBanner('b1', 'solo')];
    const ledger  = appendEntry([], { siteId: 'solo', type: 'earn', amount: 5, reason: 'test' });

    const { banner, updatedLedger } = selectBanner(members, banners, ledger, 'solo');
    assert.equal(banner, null);
    assert.equal(updatedLedger.length, ledger.length, 'ledger must not change when no candidates');
  });

  test('zero-credit member still has weight 1 and can be selected', () => {
    const members = [makeMember('requester'), makeMember('broke')];
    const banners = [makeBanner('b1', 'broke')];
    const ledger  = []; // 'broke' has 0 credits

    let selected = 0;
    for (let i = 0; i < 50; i++) {
      const { banner } = selectBanner(members, banners, ledger, 'requester');
      if (banner && banner.siteId === 'broke') selected++;
    }
    assert.ok(selected > 0, 'zero-credit site should occasionally be selected (weight=1)');
  });

  test('ledger atomicity — both spend and earn entries are appended', () => {
    const members = [makeMember('requester'), makeMember('publisher')];
    const banners = [makeBanner('b1', 'publisher')];
    const ledger  = appendEntry([], { siteId: 'requester', type: 'earn', amount: 10, reason: 'test' });

    const { updatedLedger } = selectBanner(members, banners, ledger, 'requester');
    // Should have original entry + spend + earn = 3
    assert.equal(updatedLedger.length, 3);

    const spendEntries = updatedLedger.filter(e => e.siteId === 'requester' && e.type === 'spend');
    const earnEntries  = updatedLedger.filter(e => e.siteId === 'publisher'  && e.type === 'earn');
    assert.equal(spendEntries.length, 1);
    assert.equal(earnEntries.length,  1);
  });

  test('weight distribution — higher-credit site selected more often (1000 iterations)', () => {
    const members = [makeMember('requester'), makeMember('rich'), makeMember('poor')];
    const banners = [makeBanner('b1', 'rich'), makeBanner('b2', 'poor')];
    // 'rich' has balance 100, 'poor' has balance 1 → weight ratio 100:1
    let ledger = appendEntry([], { siteId: 'rich', type: 'earn', amount: 100, reason: 'test' });
    ledger     = appendEntry(ledger, { siteId: 'poor', type: 'earn', amount: 1, reason: 'test' });

    const counts = { rich: 0, poor: 0 };
    for (let i = 0; i < 1000; i++) {
      const { banner } = selectBanner(members, banners, ledger, 'requester');
      if (banner) counts[banner.siteId]++;
    }
    // 'rich' should be selected far more than 'poor'; expect at least 85% of selections
    assert.ok(counts.rich > counts.poor * 5,
      `rich (${counts.rich}) should dominate poor (${counts.poor}) by at least 5× given 100:1 weight`);
  });

  test('returns correct banner shape', () => {
    const members = [makeMember('requester'), makeMember('publisher')];
    const banners = [makeBanner('banner-123', 'publisher')];
    const ledger  = [];

    const { banner } = selectBanner(members, banners, ledger, 'requester');
    assert.ok(banner !== null);
    assert.equal(typeof banner.bannerId, 'string');
    assert.equal(typeof banner.imageData, 'string');
    assert.equal(banner.width,  468);
    assert.equal(banner.height, 60);
  });
});
