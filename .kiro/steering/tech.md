---
inclusion: always
---

# Ghost Banner Exchange — Technical Steering

## Hard constraints

| Constraint | Detail |
|---|---|
| No build step | Vanilla HTML + CSS + ES modules, loadable directly in a browser via `file://` or any static host |
| No server | Zero backend; no Node.js runtime in production |
| No frameworks | No React, Vue, Svelte, etc. Plain DOM APIs only |
| No bundler | No Webpack, Vite, Rollup, esbuild, etc. |
| Static hosting | Must deploy to GitHub Pages with a single `git push` |
| Data layer | `localStorage` only; versioned schema; export/import JSON; reset with confirmation |

## Runtime environment

- **Target browsers:** latest evergreen Chrome, Firefox, Safari, Edge.
- **ES module imports** use relative paths (`.js` extensions required for browser compatibility).
- **No `type="module"` polyfills** needed; drop legacy IE support entirely.

## Module and file conventions

- All JavaScript lives under `src/`.
- Pure logic (no DOM) lives in `src/core/` — this is the boundary that unit tests cover.
- UI components live in `src/ui/`.
- Shared constants and helpers live in `src/lib/`.
- Entry point for each page is a small `<script type="module">` inline or referenced from the HTML file at the repo root.

## Data model — localStorage schema

Schema version key: `gbe:schemaVersion` (integer, currently `1`).

| Key | Type | Description |
|---|---|---|
| `gbe:schemaVersion` | number | Incremented on breaking changes; triggers migration on load |
| `gbe:identity` | `Identity` | The current user's site registration |
| `gbe:members` | `Member[]` | All registered sites (includes seed data) |
| `gbe:banners` | `Banner[]` | All 468×60 banner records (data-URL or SVG string) |
| `gbe:ledger` | `LedgerEntry[]` | Append-only credit log |
| `gbe:events` | `ImpressionEvent[]` | Click and impression events (capped at 10 000 entries, FIFO) |
| `gbe:webringSeed` | number | Current webring cursor index |

### Core types (TypeScript-style pseudocode for documentation)

```
Identity  { siteId: string, siteName: string, siteUrl: string, registeredAt: number }
Member    { siteId: string, siteName: string, siteUrl: string, bannerIds: string[], registeredAt: number, active: boolean }
Banner    { bannerId: string, siteId: string, imageData: string, width: 468, height: 60, createdAt: number }
LedgerEntry { entryId: string, siteId: string, type: 'earn'|'spend', amount: number, reason: string, ts: number }
ImpressionEvent { eventId: string, bannerSiteId: string, hostSiteId: string, type: 'impression'|'click', ts: number }
```

## Credit ledger rules

- Ledger is **append-only**; entries are never mutated or deleted.
- Credit balance for a site = sum of `earn` entries − sum of `spend` entries.
- Minimum balance floor is `0`; a site with 0 credits still participates in rotation but at minimum weight.
- Weight formula: `weight = max(1, creditBalance)` — ensures every active member always has nonzero weight.

## Rotation engine rules

- Input: list of active `Member` records with balances, requesting `siteId`.
- Filter: exclude the requesting site's own banners.
- Weight each remaining site by `max(1, balance)`.
- Perform a **weighted random selection** (alias method or linear scan; linear scan is acceptable given the member count).
- Return the selected `Banner` record.
- Deduct 1 credit from the requesting site's ledger (append a `spend` entry) and add 1 credit to the selected banner's owner (append an `earn` entry) **in the same synchronous call** so the ledger stays balanced.

## Testing

- Tests live in `src/core/*.test.js`.
- Run with `node --test` (Node.js built-in test runner, v18+).
- Tests must not import any DOM API — `src/core/` modules must be pure.
- Cover: ledger balance calculation, rotation weight distribution (statistical), edge cases (single member, zero credits, own-banner exclusion).

## Error handling

- All `localStorage` reads are wrapped in try/catch; corrupt or missing keys fall back to defaults.
- Schema version mismatch triggers a migration function; unrecognized future versions show a warning and fall back to defaults rather than crashing.
- Canvas API errors (e.g. security errors on `toDataURL`) are caught and surfaced as user-facing messages, not silent failures.

## Performance

- Event log is capped at 10 000 entries (FIFO drop oldest) to prevent unbounded localStorage growth.
- Banner image data stored as data-URLs; warn the user in the UI if a single banner exceeds 100 KB.
- No synchronous `localStorage` reads in animation-frame callbacks; cache values in memory and sync to storage on logical state transitions.

## Deployment

- `index.html` at repo root is the app entry point.
- `embed.html` at repo root is the standalone embed preview page.
- A `README.md` explains setup, the embed snippet, and how to run tests.
- GitHub Pages serves the repo root directly (no `/docs` subfolder needed).
