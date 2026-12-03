# Ghost Banner Exchange — Design

## Decisions

The following decisions were made during implementation and supersede or extend the original design where they conflict.

### Embed mechanism: iframe + widget.html
The embed snippet uses an `<iframe>` pointing to `widget.html?host=<siteId>`, served from the same origin as the app (GitHub Pages). Because the iframe shares the app's origin, its `localStorage` is the same data store — no cross-origin messaging is needed. `widget.html` is a minimal page that imports only `rotation-widget.js` and renders the 468×60 banner. `embed.html` is a mock host-site preview that embeds `widget.html` via the real iframe snippet. The snippet base URL is computed at runtime from `window.location` (strips the filename from the path), so the snippet works correctly on any host and sub-path without hardcoding.

### Click tracking and navigation
Clicking a banner records a `click` ImpressionEvent in localStorage (via `appendEvent`) and opens the advertiser's URL in a new tab with `rel="noopener noreferrer"`. The click handler is attached to the `<a>` element inside `rotation-widget.js` and does not prevent the default navigation.

### Dashboard additions
The dashboard shows: a "Ratio 1:1" explanation box; the last 10 ledger entries for the current member in a table (newest first); and a "Haunt the Network" simulation button (labeled clearly as a simulation) that runs `selectBanner()` 25 times and writes the resulting ledger and event updates to localStorage, then dispatches `gbe:stateChanged` to trigger a re-render.

### Visual style
- Background: deep purple-black (`#0d0010`) with `#130020` surface and `#1a002e` elevated surface.
- Primary accents: toxic green (`#39ff14`) and pumpkin orange (`#ff7a00`).
- Typography: `Press Start 2P` (Google Fonts) for headings; `VT323` (Google Fonts) for body text at 20 px.
- CRT effect: scanline overlay via `::after` pseudo-element on `body.crt`; CRT flicker keyframe on `::before`; glow-pulse keyframes for green and orange text. All wrapped in `@media (prefers-reduced-motion: no-preference)`.
- "Now haunting" ticker: CSS `marquee`-style animation via `ticker-scroll` keyframe on a wide `inline-block` element inside `#haunting-ticker`.
- 88×31 retro button strip in footer; "Best viewed in Netscape Navigator 3.0" humour badge.
- Under-construction ghost in pure CSS (`.css-ghost`, `.css-ghost-body`, `.css-ghost-skirt`) with a floating animation.
- Mobile-first responsive layout: single column below 640 px; banners use `max-width: 100%; height: auto`.

### Seed data banner rendering
Seed banners are drawn at runtime in the browser using `OffscreenCanvas` (or a detached `<canvas>` element) with custom canvas drawing functions for each of the four spooky templates. The `seedIfEmpty()` function guards all DOM/canvas use with `typeof localStorage === 'undefined'` and `typeof OffscreenCanvas !== 'undefined'` checks, so the module loads safely under Node.js without errors (canvas operations are skipped, returning a minimal 1×1 fallback PNG data-URL).

### Storage key for schema version in schema.js
`src/core/schema.js` defines the storage key string `'gbe:schemaVersion'` as a local constant rather than importing from `src/lib/constants.js`, keeping `src/core/` free of `src/lib/` imports and DOM-free for Node.js testability. The exported `CURRENT_VERSION` constant mirrors `SCHEMA_VERSION` from `src/lib/constants.js` and both are kept in sync manually.



## Architecture overview

Ghost Banner Exchange is a zero-dependency, single-origin static web app. There is no server, no build pipeline, and no network requests at runtime. All state lives in `localStorage`. The app is structured as a layered module graph:

```
index.html / embed.html
        │
        ▼
   src/ui/*          ← DOM rendering, event wiring, canvas drawing
        │
        ▼
   src/lib/*         ← localStorage adapters, ID generation, date utils, constants
        │
        ▼
   src/core/*        ← Pure logic: ledger, rotation engine, event helpers, schema
```

Dependency arrows are one-way. `src/core/` has no imports outside itself and no knowledge of the browser environment — this is what makes it testable with `node --test` without a DOM shim.

---

## Data model

All state is serialized as JSON and stored under `localStorage` keys prefixed `gbe:`. The schema version (`gbe:schemaVersion`) is read on every app load; mismatches trigger a migration chain before any other read.

### Types

```js
// Identity — the current user's own registration (one per browser)
{
  siteId:       string,   // crypto.randomUUID() or fallback
  siteName:     string,
  siteUrl:      string,   // must start with https:// or http://
  registeredAt: number    // Date.now()
}

// Member — every registered site (includes seed data)
{
  siteId:       string,
  siteName:     string,
  siteUrl:      string,
  bannerIds:    string[], // references Banner.bannerId
  registeredAt: number,
  active:       boolean,
  seed:         boolean   // true for pre-loaded demo sites
}

// Banner — a 468×60 image stored as a data-URL
{
  bannerId:  string,
  siteId:    string,
  imageData: string,  // data:image/png;base64,... or data:image/gif;base64,...
  width:     468,     // literal, always 468
  height:    60,      // literal, always 60
  createdAt: number
}

// LedgerEntry — append-only credit record
{
  entryId: string,
  siteId:  string,
  type:    'earn' | 'spend',
  amount:  number,  // always positive; sign is determined by `type`
  reason:  string,  // e.g. 'impression_served', 'impression_received', 'starter_bonus'
  ts:      number
}

// ImpressionEvent — click or impression log
{
  eventId:      string,
  bannerSiteId: string,  // owner of the displayed banner
  hostSiteId:   string,  // site that displayed it
  type:         'impression' | 'click',
  ts:           number
}
```

### Storage keys

| Key | Type | Notes |
|---|---|---|
| `gbe:schemaVersion` | `number` | Current: `1` |
| `gbe:identity` | `Identity \| null` | Null until first registration |
| `gbe:members` | `Member[]` | Includes seed members |
| `gbe:banners` | `Banner[]` | All banners for all members |
| `gbe:ledger` | `LedgerEntry[]` | Append-only; never mutated |
| `gbe:events` | `ImpressionEvent[]` | Capped at 10 000 entries |
| `gbe:webringSeed` | `number` | Webring cursor index |

---

## Credit ledger algorithm

The ledger is an append-only list of `LedgerEntry` records. Balance is always computed by reducing the full list — never stored as a derived field, to avoid inconsistency.

```js
// src/core/ledger.js

/** Returns the credit balance for a given siteId. */
function getBalance(ledger, siteId) {
  return ledger
    .filter(e => e.siteId === siteId)
    .reduce((sum, e) => e.type === 'earn' ? sum + e.amount : sum - e.amount, 0);
}

/** Appends a new entry. Returns the new ledger array (pure, no mutation). */
function appendEntry(ledger, { siteId, type, amount, reason }) {
  const entry = {
    entryId: uid(),
    siteId,
    type,
    amount,
    reason,
    ts: Date.now()
  };
  return [...ledger, entry];
}
```

**Corrected credit flow (classic 1:1 exchange):**

When a host site displays a banner:
- The **host** earns +1 credit (`earn`, reason `"banner_displayed"`).
- The **banner owner** spends 1 credit (`spend`, reason `"banner_shown_elsewhere"`).
- If the banner owner's balance is already 0, the spend entry is skipped (balance floor).

This matches the original LinkExchange model: showing someone else's banner rewards you, and having your banner shown elsewhere costs you. Only candidates with `balance >= 1` enter the weighted pool so owners pay for exposure. If no candidate has balance ≥ 1, all active members with banners fall back to weight 1 so the network never stalls.

---

## Rotation engine algorithm

```js
// src/core/rotation.js

/**
 * Selects a banner to display for `requestingSiteId`.
 *
 * Credit flow (corrected — classic 1:1 exchange):
 *   - Host site (requester) earns +1 (reason "banner_displayed").
 *   - Banner owner spends 1 (reason "banner_shown_elsewhere") — only if balance > 0.
 *
 * Candidate eligibility:
 *   - Primary pool: active members with banners and balance >= 1; weight = balance.
 *   - Fallback pool (all broke): active members with banners (excl. requester); weight = 1 each.
 *   - Requester's own banners are always excluded.
 *
 * @param {Member[]}      members   - All active members
 * @param {Banner[]}      banners   - All banners
 * @param {LedgerEntry[]} ledger    - Current ledger
 * @param {string}        requestingSiteId
 * @returns {{ banner: Banner|null, updatedLedger: LedgerEntry[] }}
 */
function selectBanner(members, banners, ledger, requestingSiteId) {
  // 1. Build base pool: active members with banners, excluding requester
  const pool = members.filter(m =>
    m.active &&
    m.siteId !== requestingSiteId &&
    banners.some(b => b.siteId === m.siteId)
  );

  if (pool.length === 0) return { banner: null, updatedLedger: ledger };

  // 2. Primary: only members with balance >= 1; weight = balance
  let candidates = pool.filter(m => getBalance(ledger, m.siteId) >= 1);
  let weights    = candidates.map(m => getBalance(ledger, m.siteId));

  // 3. Fallback: if no one has credits, all pool members at weight 1
  if (candidates.length === 0) {
    candidates = pool;
    weights    = candidates.map(() => 1);
  }

  const totalWeight = weights.reduce((a, b) => a + b, 0);

  // 4. Weighted linear scan
  let rand = Math.random() * totalWeight;
  let selectedMember = candidates[candidates.length - 1]; // safe fallback
  for (let i = 0; i < candidates.length; i++) {
    rand -= weights[i];
    if (rand <= 0) { selectedMember = candidates[i]; break; }
  }

  // 5. Pick a random banner from the selected member
  const memberBanners = banners.filter(b => b.siteId === selectedMember.siteId);
  const banner = memberBanners[Math.floor(Math.random() * memberBanners.length)];

  // 6. Update ledger atomically (pure — returns new array):
  //    Host earns +1, owner spends 1 (skipped if owner balance is 0)
  let newLedger = appendEntry(ledger, {
    siteId: requestingSiteId,
    type:   'earn',
    amount: 1,
    reason: 'banner_displayed',
  });
  const ownerBalance = getBalance(newLedger, selectedMember.siteId);
  if (ownerBalance > 0) {
    newLedger = appendEntry(newLedger, {
      siteId: selectedMember.siteId,
      type:   'spend',
      amount: 1,
      reason: 'banner_shown_elsewhere',
    });
  }

  return { banner, updatedLedger: newLedger };
}
```

The function is pure: it takes all inputs as arguments and returns new arrays. The caller is responsible for persisting the updated ledger to localStorage.

### Decision: Economics correction

The original implementation had the credit flow inverted: the host was spending and the owner was earning. The correct classic 1:1 exchange model is: **you earn by displaying someone else's banner, and you spend when yours is displayed elsewhere**. This was corrected in Phase 10 (T-43). The dashboard "Haunt the Network" simulation correctly increases the user's credit balance by 25 after the fix.

---

## Event log management

```js
// src/core/events.js

const EVENT_CAP = 10_000;

/** Appends an event and enforces the FIFO cap. Pure function. */
function appendEvent(events, event) {
  const next = [...events, { ...event, eventId: uid(), ts: Date.now() }];
  return next.length > EVENT_CAP ? next.slice(next.length - EVENT_CAP) : next;
}
```

---

## Schema migration

`src/core/schema.js` exports a `migrate(rawData, currentVersion)` function. It runs the data through a chain of versioned migration functions:

```js
const migrations = {
  1: (data) => data  // v1 is the baseline; no-op
  // future: 2: (data) => { ...transform... }
};

function migrate(rawData, currentVersion) {
  let version = rawData.schemaVersion ?? 0;
  while (version < currentVersion) {
    version++;
    rawData = migrations[version]?.(rawData) ?? rawData;
  }
  return { ...rawData, schemaVersion: currentVersion };
}
```

If `rawData.schemaVersion` is greater than `currentVersion` (data from a future app version), migration is skipped and a warning object is returned alongside the raw data, allowing the UI layer to decide how to surface the warning.

---

## Component map

### `src/ui/register.js`
Renders the registration form (`#register` section). On submit: validates URL, calls `uid()` for `siteId`, writes `gbe:identity` and adds the member to `gbe:members`, appends 10 starter bonus ledger entries, then emits a `gbe:registered` CustomEvent that the app shell listens to for navigation.

### `src/ui/banner-upload.js`
Handles `<input type="file">` for PNG/GIF/JPEG. Loads the file into an `<img>` element, checks `naturalWidth === 468 && naturalHeight === 60`, converts to data-URL, checks size, then stores the `Banner` record. Emits `gbe:bannerSaved`.

### `src/ui/banner-generator.js`
Renders a `<canvas width="468" height="60">` with a template selector and text inputs. Four built-in templates draw different Halloween scenes using the Canvas 2D API. On "Use this banner", calls `canvas.toDataURL('image/png')` inside a try/catch and stores the result. Emits `gbe:bannerSaved`.

### `src/ui/snippet.js`
Renders the embed snippet in a `<textarea readonly>` with a "Copy" button. Uses `navigator.clipboard.writeText()` with a fallback to `textarea.select()`. Shows a toast on success.

### `src/ui/dashboard.js`
Reads `gbe:events` and `gbe:ledger` from storage, computes aggregates, and renders counters and a `<canvas>` bar chart. Listens to a `gbe:stateChanged` CustomEvent to re-render reactively. The chart is drawn imperatively with Canvas 2D API; no chart library. Skips animation when `window.matchMedia('(prefers-reduced-motion: reduce)').matches`.

### `src/ui/crypt.js`
Reads `gbe:members` and `gbe:banners`, renders a card grid. Tombstone SVG for missing banners. Sorted by `registeredAt` descending.

### `src/ui/webring.js`
Reads/writes `gbe:webringSeed`. "Next" increments and wraps, "Previous" decrements and wraps, then opens the target `siteUrl` in a new tab. Disables both buttons when `members.length <= 1`.

### `src/ui/rotation-widget.js`
Used exclusively by `embed.html`. Reads `gbe:identity` for the host `siteId`, calls the rotation engine, renders the resulting banner in an `<a><img></a>` link, and records the impression event. Self-contained: imports from `src/core/` and `src/lib/` only.

### `src/ui/toast.js`
A minimal ARIA live-region toast system. `showToast(message, type)` appends a `<div role="status">` to a fixed overlay container, removes it after 3 seconds. No animation when reduced-motion is active.

### `assets/seed/seed.js`
Exports a `seedIfEmpty()` function. Checks for `gbe:members`; if absent, writes 8–10 fictional member records with canvas-generated banners and starting credit balances. All seed site URLs use the fictional `.ghost` TLD to prevent accidental real navigation.

---

## Navigation / routing

`index.html` uses hash-based navigation. The app shell (`<script type="module">`) listens to `hashchange` and `gbe:registered` events and toggles `hidden` on the five `<section>` elements (`#register`, `#dashboard`, `#crypt`, `#webring`, `#settings`). No router library. On first load: if `gbe:identity` is null, show `#register`; otherwise show `#dashboard`.

---

## CSS architecture

Three stylesheet files are loaded in order:

1. **`main.css`** — CSS custom properties (`--gbe-*`), reset, layout (CSS Grid / Flexbox), responsive breakpoints. Single column below 640 px.
2. **`crt.css`** — `@keyframes` for CRT scanlines (pseudo-element overlay) and glow pulse. All motion-producing rules are wrapped in `@media (prefers-reduced-motion: no-preference)`.
3. **`pixel.css`** — `@import` for Press Start 2P from Google Fonts; utility classes `.pixel-text`, `.glow-text`, `.retro-border`.

Custom property palette:

```css
--gbe-bg:        #0a0a0a;
--gbe-surface:   #111111;
--gbe-red:       #8b0000;
--gbe-red-bright:#cc0000;
--gbe-green:     #00ff41;
--gbe-white:     #e8e8e8;
--gbe-gray:      #555555;
--gbe-glow:      0 0 8px #cc0000, 0 0 16px #8b0000;
--gbe-font:      'Press Start 2P', monospace;
```

---

## Error handling strategy

| Scenario | Handling |
|---|---|
| `localStorage` read throws | `try/catch` in `src/lib/storage.js`; return default value; log to console |
| `localStorage` quota exceeded on write | Catch `QuotaExceededError`; show toast "Storage full — export and reset to continue" |
| Banner file wrong dimensions | Inline validation error below the upload input; upload is blocked |
| Canvas `toDataURL()` security error | Caught in `banner-generator.js`; user-facing toast; no corrupt record written |
| Import JSON missing `schemaVersion` | Show warning toast; abort import |
| Import JSON from future version | Show compatibility warning toast; allow import with caveat |
| Single-member network (no rotation candidates) | Return placeholder "coming soon" banner; no ledger change; show ghost empty-state |

---

## Testing strategy

Tests live in `src/core/*.test.js` and run with `node --test` (Node.js ≥ 18 built-in runner). No test framework, no DOM, no additional dependencies.

### `src/core/ledger.test.js` — coverage targets

| Test | Scenario |
|---|---|
| `getBalance` empty ledger | Returns 0 |
| `getBalance` earn-only | Returns correct sum |
| `getBalance` earn + spend | Returns difference |
| `getBalance` other sites ignored | Only counts matching `siteId` |
| `appendEntry` returns new array | Does not mutate input |
| `appendEntry` correct shape | Entry has all required fields |
| Balance floor | Negative raw sum → treated as 0 for weight |

### `src/core/rotation.test.js` — coverage targets

| Test | Scenario |
|---|---|
| Own-banner exclusion | Requester's banners never returned |
| Single-member pool | Returns `null` banner, ledger unchanged |
| Zero-balance fallback | When all candidates have balance 0, falls back to weight-1 pool and still selects |
| Corrected earn/spend direction | Host earns +1 (`banner_displayed`); owner spends 1 (`banner_shown_elsewhere`) |
| Spend skipped when owner at 0 | Only 1 ledger entry (the host earn) when owner balance is 0 |
| Weight distribution | Run 1 000 iterations; higher-credit site selected more often (χ² test or ratio check) |
| Returns correct banner shape | Result has `bannerId`, `imageData`, `width`, `height` |

### Running tests

```sh
node --test src/core/*.test.js
```
