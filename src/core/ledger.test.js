// Ghost Banner Exchange — ledger unit tests
// Run with: node --test src/core/

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { getBalance, appendEntry, weightForSite } from './ledger.js';

describe('getBalance', () => {
  test('empty ledger returns 0', () => {
    assert.equal(getBalance([], 'site-a'), 0);
  });

  test('earn-only entries sum correctly', () => {
    let ledger = [];
    ledger = appendEntry(ledger, { siteId: 'site-a', type: 'earn', amount: 5, reason: 'test' });
    ledger = appendEntry(ledger, { siteId: 'site-a', type: 'earn', amount: 3, reason: 'test' });
    assert.equal(getBalance(ledger, 'site-a'), 8);
  });

  test('earn and spend entries compute correct difference', () => {
    let ledger = [];
    ledger = appendEntry(ledger, { siteId: 'site-a', type: 'earn',  amount: 10, reason: 'test' });
    ledger = appendEntry(ledger, { siteId: 'site-a', type: 'spend', amount: 3,  reason: 'test' });
    assert.equal(getBalance(ledger, 'site-a'), 7);
  });

  test('entries for other sites are ignored', () => {
    let ledger = [];
    ledger = appendEntry(ledger, { siteId: 'site-b', type: 'earn', amount: 100, reason: 'test' });
    ledger = appendEntry(ledger, { siteId: 'site-a', type: 'earn', amount: 2,   reason: 'test' });
    assert.equal(getBalance(ledger, 'site-a'), 2);
  });
});

describe('appendEntry', () => {
  test('does not mutate the input array', () => {
    const original = [];
    const result = appendEntry(original, { siteId: 'site-a', type: 'earn', amount: 1, reason: 'test' });
    assert.equal(original.length, 0, 'original should be unchanged');
    assert.equal(result.length, 1);
  });

  test('appended entry has the correct shape', () => {
    const ledger = appendEntry([], { siteId: 'site-x', type: 'spend', amount: 2, reason: 'impression_served' });
    const entry = ledger[0];
    assert.equal(typeof entry.entryId, 'string');
    assert.ok(entry.entryId.length > 0);
    assert.equal(entry.siteId, 'site-x');
    assert.equal(entry.type, 'spend');
    assert.equal(entry.amount, 2);
    assert.equal(entry.reason, 'impression_served');
    assert.equal(typeof entry.ts, 'number');
  });
});

describe('balance floor / weightForSite', () => {
  test('weightForSite returns at least 1 even when balance is negative', () => {
    let ledger = [];
    // Spend more than earned — raw balance goes negative
    ledger = appendEntry(ledger, { siteId: 'site-a', type: 'earn',  amount: 1, reason: 'test' });
    ledger = appendEntry(ledger, { siteId: 'site-a', type: 'spend', amount: 5, reason: 'test' });
    const rawBalance = getBalance(ledger, 'site-a');
    assert.ok(rawBalance < 0, 'raw balance should be negative');
    assert.equal(weightForSite(ledger, 'site-a'), 1);
  });

  test('weightForSite equals balance when balance > 1', () => {
    let ledger = [];
    ledger = appendEntry(ledger, { siteId: 'site-a', type: 'earn', amount: 20, reason: 'starter' });
    assert.equal(weightForSite(ledger, 'site-a'), 20);
  });
});
