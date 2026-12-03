// Ghost Banner Exchange — localStorage adapters
// All reads are wrapped in try/catch; all keys are prefixed `gbe:`.

const GBE_PREFIX = 'gbe:';

/**
 * Read a localStorage key, JSON-parsing the value.
 * Returns `fallback` if the key is absent or JSON is corrupt.
 *
 * @param {string} key
 * @param {*} fallback
 * @returns {*}
 */
export function readKey(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[GBE] readKey failed for', key, err);
    return fallback;
  }
}

/**
 * Write a value to localStorage as JSON.
 * On QuotaExceededError, dispatches a `gbe:storageError` CustomEvent on window.
 *
 * @param {string} key
 * @param {*} value
 */
export function writeKey(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('[GBE] writeKey failed for', key, err);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gbe:storageError', { detail: { key, err } }));
    }
  }
}

/**
 * Remove all `gbe:*` keys from localStorage.
 */
export function clearAllKeys() {
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(GBE_PREFIX)) keysToRemove.push(k);
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  } catch (err) {
    console.error('[GBE] clearAllKeys failed', err);
  }
}

/**
 * Returns a plain object containing all `gbe:*` keys and their raw values.
 * Values are JSON-parsed so the export is a proper JS object tree.
 *
 * @returns {Record<string, *>}
 */
export function exportAll() {
  const result = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(GBE_PREFIX)) {
        try {
          result[k] = JSON.parse(localStorage.getItem(k));
        } catch {
          result[k] = localStorage.getItem(k);
        }
      }
    }
  } catch (err) {
    console.error('[GBE] exportAll failed', err);
  }
  return result;
}

/**
 * Writes all key/value pairs from `data` whose keys start with `gbe:`.
 * Existing keys that are absent from `data` are left untouched.
 *
 * @param {Record<string, *>} data
 */
export function importAll(data) {
  for (const [k, v] of Object.entries(data)) {
    if (k.startsWith(GBE_PREFIX)) {
      writeKey(k, v);
    }
  }
}
