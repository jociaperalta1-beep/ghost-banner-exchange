// Ghost Banner Exchange — date helpers

/**
 * Formats a Unix timestamp (ms) as a 'YYYY-MM-DD' string in UTC.
 *
 * @param {number} ts
 * @returns {string}
 */
export function formatDate(ts) {
  const d = new Date(ts);
  const yyyy = d.getUTCFullYear();
  const mm   = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd   = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Returns the Unix timestamp (ms) for midnight UTC of the day that
 * contains the given timestamp.
 *
 * @param {number} ts
 * @returns {number}
 */
export function startOfDay(ts) {
  const d = new Date(ts);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}
