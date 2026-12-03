// Ghost Banner Exchange — data schema, factory functions, and migrations
// No DOM dependencies. Safe to import in Node.js.

import { uid } from '../lib/uid.js';

export const CURRENT_VERSION = 1;

// ── Factory functions ────────────────────────────────────────────────────────

/**
 * @param {{ siteId?: string, siteName: string, siteUrl: string }} opts
 * @returns {import('./schema.js').Identity}
 */
export function makeIdentity({ siteId, siteName, siteUrl }) {
  return {
    siteId:       siteId ?? uid(),
    siteName,
    siteUrl,
    registeredAt: Date.now(),
  };
}

/**
 * @param {{ siteId?: string, siteName: string, siteUrl: string, seed?: boolean }} opts
 * @returns {import('./schema.js').Member}
 */
export function makeMember({ siteId, siteName, siteUrl, seed = false }) {
  return {
    siteId:       siteId ?? uid(),
    siteName,
    siteUrl,
    bannerIds:    [],
    registeredAt: Date.now(),
    active:       true,
    seed,
  };
}

/**
 * @param {{ bannerId?: string, siteId: string, imageData: string }} opts
 * @returns {import('./schema.js').Banner}
 */
export function makeBanner({ bannerId, siteId, imageData }) {
  return {
    bannerId:  bannerId ?? uid(),
    siteId,
    imageData,
    width:     468,
    height:    60,
    createdAt: Date.now(),
  };
}

/**
 * @param {{ siteId: string, type: 'earn'|'spend', amount: number, reason: string }} opts
 * @returns {import('./schema.js').LedgerEntry}
 */
export function makeLedgerEntry({ siteId, type, amount, reason }) {
  return {
    entryId: uid(),
    siteId,
    type,
    amount,
    reason,
    ts: Date.now(),
  };
}

/**
 * @param {{ bannerSiteId: string, hostSiteId: string, type: 'impression'|'click' }} opts
 * @returns {import('./schema.js').ImpressionEvent}
 */
export function makeImpressionEvent({ bannerSiteId, hostSiteId, type }) {
  return {
    eventId:      uid(),
    bannerSiteId,
    hostSiteId,
    type,
    ts: Date.now(),
  };
}

// ── Migration chain ──────────────────────────────────────────────────────────

/** Versioned migration functions. Each receives the full data object and returns a transformed copy. */
const migrations = {
  1: (data) => data, // v1 is the baseline — no-op
  // future versions added here, e.g.:
  // 2: (data) => { return { ...data, newField: defaultValue }; }
};

/**
 * Migrates raw export data to the current schema version.
 *
 * If `rawData.schemaVersion` exceeds `currentVersion`, migration is skipped
 * and a warning is returned alongside the raw data so the UI can surface it.
 *
 * @param {Record<string, *>} rawData     — the full imported data object
 * @param {number}            currentVersion
 * @returns {{ data: Record<string, *>, warning?: string }}
 */
export function migrate(rawData, currentVersion = CURRENT_VERSION) {
  let version = rawData[SCHEMA_VERSION_KEY] ?? rawData.schemaVersion ?? 0;

  if (version > currentVersion) {
    return {
      data: rawData,
      warning: `This backup was created by a newer version of Ghost Banner Exchange (v${version}) and may not be fully compatible with this app (v${currentVersion}). Some features may not work as expected.`,
    };
  }

  let data = { ...rawData };
  while (version < currentVersion) {
    version++;
    if (migrations[version]) {
      data = migrations[version](data);
    }
  }
  data.schemaVersion = currentVersion;
  return { data };
}

// Internal constant — matches the storage key without importing storage.js
// (keeps core/ free of lib/ imports)
const SCHEMA_VERSION_KEY = 'gbe:schemaVersion';
