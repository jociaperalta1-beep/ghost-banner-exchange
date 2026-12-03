// Ghost Banner Exchange — app-wide constants
// All storage keys are prefixed `gbe:` per structure.md

export const SCHEMA_VERSION = 1;

export const KEYS = {
  schemaVersion: 'gbe:schemaVersion',
  identity:      'gbe:identity',
  members:       'gbe:members',
  banners:       'gbe:banners',
  ledger:        'gbe:ledger',
  events:        'gbe:events',
  webringSeed:   'gbe:webringSeed',
};

export const EVENT_CAP            = 10_000;
export const BANNER_WIDTH         = 468;
export const BANNER_HEIGHT        = 60;
export const BANNER_SIZE_WARN_BYTES = 100_000;
export const STARTER_CREDITS      = 10;
