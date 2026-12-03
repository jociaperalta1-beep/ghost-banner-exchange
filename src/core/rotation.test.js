// Ghost Banner Exchange — rotation engine unit tests
// Run with: node --test src/core/*.test.js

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

// ── Tests ────────────────────────────────────────────────────────────────────

describe('selectBanner', () => {
  test('own-banner exclusion — requester banners never returned', () => {
    const members = [makeMember('requester'), makeMember('other')];
    const banners = [
      makeBanner('b1', 'requester'),
      makeBanner('b2', 'other'),
    ];
    // Give 'other' enough credits to be in the primary pool
    const ledger = appendEntry([], { siteId: 'other', type: 'earn', amount: 5, reason: 'test' });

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

  test('zero-balance fallback — all-broke network still serves a banner at weight 1', () => {
    const members = [makeMember('requester'), makeMember('broke')];
    const banners = [makeBanner('b1', 'broke')];
    const ledger  = []; // 'broke' has 0 credits — falls into fallback pool

    let selected = 0;
    for (let i = 0; i < 50; i++) {
      const { banner } = selectBanner(members, banners, ledger, 'requester');
      if (banner && banner.siteId === 'broke') selected++;
    }
    assert.ok(selected > 0, 'zero-balance site should be selected via fallback pool');
  });

  test('corrected credit direction — host earns, owner spends', () => {
    const members = [makeMember('host'), makeMember('owner')];
    const banners = [makeBanner('b1', 'owner')];
    // Give owner a starting balance so they enter the primary pool
    const ledger  = appendEntry([], { siteId: 'owner', type: 'earn', amount: 5, reason: 'test' });

    const { updatedLedger } = selectBanner(members, banners, ledger, 'host');

    // Host should have earned +1
    const hostEarns = updatedLedger.filter(e => e.siteId === 'host' && e.type === 'earn');
    assert.equal(hostEarns.length, 1, 'host should have exactly one earn entry');
    assert.equal(hostEarns[0].reason, 'banner_displayed');
    assert.equal(hostEarns[0].amount, 1);

    // Owner should have spent 1
    const ownerSpends = updatedLedger.filter(e => e.siteId === 'owner' && e.type === 'spend');
    assert.equal(ownerSpends.length, 1, 'owner should have exactly one spend entry');
    assert.equal(ownerSpends[0].reason, 'banner_shown_elsewhere');
    assert.equal(ownerSpends[0].amount, 1);
  });

  test('owner spend skipped when owner balance is 0', () => {
    const members = [makeMember('host'), makeMember('broke-owner')];
    const banners = [makeBanner('b1', 'broke-owner')];
    const ledger  = []; // 'broke-owner' has balance 0 — fallback pool, no spend

    const { updatedLedger } = selectBanner(members, banners, ledger, 'host');

    // Host still earns
    const hostEarns = updatedLedger.filter(e => e.siteId === 'host' && e.type === 'earn');
    assert.equal(hostEarns.length, 1, 'host should still earn even when owner is broke');

    // Owner should NOT have a spend entry (would push below 0)
    const ownerSpends = updatedLedger.filter(e => e.siteId === 'broke-owner' && e.type === 'spend');
    assert.equal(ownerSpends.length, 0, 'spend must be skipped when owner balance is 0');
  });

  test('weight distribution — higher-credit owner selected more often (1000 iterations)', () => {
    const members = [makeMember('requester'), makeMember('rich'), makeMember('less-rich')];
    const banners = [makeBanner('b1', 'rich'), makeBanner('b2', 'less-rich')];
    // 'rich' has balance 100, 'less-rich' has balance 5 → weight ratio 100:5 = 20:1
    let ledger = appendEntry([], { siteId: 'rich',      type: 'earn', amount: 100, reason: 'test' });
    ledger     = appendEntry(ledger, { siteId: 'less-rich', type: 'earn', amount: 5,   reason: 'test' });

    const counts = { rich: 0, 'less-rich': 0 };
    for (let i = 0; i < 1000; i++) {
      const { banner } = selectBanner(members, banners, ledger, 'requester');
      if (banner) counts[banner.siteId] = (counts[banner.siteId] ?? 0) + 1;
    }
    // 'rich' should dominate; at 20:1 odds expect rich > 5× less-rich
    assert.ok(counts.rich > counts['less-rich'] * 5,
      `rich (${counts.rich}) should dominate less-rich (${counts['less-rich']}) by at least 5× given 20:1 weight`);
  });

  test('returns correct banner shape', () => {
    const members = [makeMember('requester'), makeMember('publisher')];
    const banners = [makeBanner('banner-123', 'publisher')];
    const ledger  = appendEntry([], { siteId: 'publisher', type: 'earn', amount: 5, reason: 'test' });

    const { banner } = selectBanner(members, banners, ledger, 'requester');
    assert.ok(banner !== null);
    assert.equal(typeof banner.bannerId, 'string');
    assert.equal(typeof banner.imageData, 'string');
    assert.equal(banner.width,  468);
    assert.equal(banner.height, 60);
  });
});
