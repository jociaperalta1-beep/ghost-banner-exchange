// Ghost Banner Exchange — ID generation

/**
 * Returns a unique string ID.
 * Uses crypto.randomUUID() when available (all evergreen browsers),
 * falls back to timestamp + random hex.
 *
 * @returns {string}
 */
export function uid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
