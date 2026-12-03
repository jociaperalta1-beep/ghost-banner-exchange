// Ghost Banner Exchange — impression/click event helpers
// Pure functions only. No DOM, no localStorage, no side effects.

import { uid } from '../lib/uid.js';
import { EVENT_CAP } from '../lib/constants.js';
import { startOfDay } from '../lib/date.js';

/**
 * Appends a new event and enforces the FIFO cap (EVENT_CAP = 10 000).
 * Returns a new array; does not mutate the input.
 *
 * @param {Array}  events         — existing event log
 * @param {{ bannerSiteId: string, hostSiteId: string, type: 'impression'|'click' }} opts
 * @returns {Array}
 */
export function appendEvent(events, { bannerSiteId, hostSiteId, type }) {
  const event = {
    eventId:      uid(),
    bannerSiteId,
    hostSiteId,
    type,
    ts: Date.now(),
  };
  const next = [...events, event];
  return next.length > EVENT_CAP ? next.slice(next.length - EVENT_CAP) : next;
}

/**
 * Returns events whose `ts` falls within the given UTC calendar day.
 *
 * @param {Array}  events
 * @param {string} isoDate — 'YYYY-MM-DD'
 * @returns {Array}
 */
export function filterByDay(events, isoDate) {
  const dayStart = startOfDay(new Date(isoDate + 'T00:00:00Z').getTime());
  const dayEnd   = dayStart + 86_400_000; // +24 h
  return events.filter(e => e.ts >= dayStart && e.ts < dayEnd);
}
