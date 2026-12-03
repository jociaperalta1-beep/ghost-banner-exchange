# Ghost Banner Exchange — Implementation Tasks

Each task references the requirement numbers it satisfies. Complete tasks in order within each phase; tasks in different phases are independent and may be parallelised where the dependency graph allows.

---

## Phase 1 — Foundation

- [ ] **T-01** Create the repository directory structure as defined in `structure.md`: `src/core/`, `src/lib/`, `src/ui/`, `assets/css/`, `assets/img/`, `assets/seed/`, `.kiro/`.  
  _Refs: structure.md_

- [ ] **T-02** Implement `src/lib/constants.js`: export `SCHEMA_VERSION = 1`, all `gbe:*` storage key strings, `EVENT_CAP = 10_000`, `BANNER_WIDTH = 468`, `BANNER_HEIGHT = 60`, `BANNER_SIZE_WARN_BYTES = 100_000`, `STARTER_CREDITS = 10`.  
  _Refs: REQ-01.4, REQ-02.3, REQ-05.6, tech.md_

- [ ] **T-03** Implement `src/lib/uid.js`: export `uid()` — returns `crypto.randomUUID()` when available, falls back to a `Date.now().toString(36) + Math.random().toString(36).slice(2)` string.  
  _Refs: tech.md_

- [ ] **T-04** Implement `src/lib/date.js`: export `formatDate(ts)` returning `YYYY-MM-DD` string, and `startOfDay(ts)` returning the Unix timestamp for midnight of the given date (UTC).  
  _Refs: REQ-07.2_

- [ ] **T-05** Implement `src/lib/storage.js`: export `readKey(key, fallback)` (try/catch, JSON.parse, return fallback on error), `writeKey(key, value)` (JSON.stringify, catch QuotaExceededError and dispatch a `gbe:storageError` CustomEvent), `clearAllKeys()` (removes all `gbe:*` keys), `exportAll()` (returns a plain object of all `gbe:*` keys), `importAll(data)` (writes all keys from the object).  
  _Refs: REQ-10.1, REQ-10.2, REQ-10.4, tech.md error handling_

---

## Phase 2 — Core logic

- [ ] **T-06** Implement `src/core/schema.js`: export the `Identity`, `Member`, `Banner`, `LedgerEntry`, `ImpressionEvent` factory functions (plain objects, documented shapes), `CURRENT_VERSION`, and `migrate(rawData, currentVersion)` with the v1 baseline no-op migration. Handle future-version data by returning a `{ data, warning }` object.  
  _Refs: REQ-10.2, REQ-10.3, tech.md data model_

- [ ] **T-07** Implement `src/core/ledger.js`: export `getBalance(ledger, siteId)`, `appendEntry(ledger, { siteId, type, amount, reason })`. Both functions must be pure (no side effects, return new arrays/values). Export `weightForSite(ledger, siteId)` = `Math.max(1, getBalance(ledger, siteId))`.  
  _Refs: REQ-05.2, REQ-05.3, tech.md credit ledger rules_

- [ ] **T-08** Implement `src/core/rotation.js`: export `selectBanner(members, banners, ledger, requestingSiteId)` as described in `design.md`. Pure function; returns `{ banner, updatedLedger }`. When no candidates exist, return `{ banner: null, updatedLedger: ledger }`.  
  _Refs: REQ-05.1, REQ-05.2, REQ-05.3, REQ-05.4_

- [ ] **T-09** Implement `src/core/events.js`: export `appendEvent(events, { bannerSiteId, hostSiteId, type })` (pure, enforces `EVENT_CAP` via FIFO slice), and `filterByDay(events, isoDate)` returning events whose `ts` falls within the given UTC day.  
  _Refs: REQ-05.5, REQ-05.6, REQ-06.1_

- [ ] **T-10** Write `src/core/ledger.test.js`: cover all seven ledger test scenarios listed in `design.md`. Use Node.js built-in `assert` and `test`/`describe` from `node:test`.  
  _Refs: design.md testing strategy_

- [ ] **T-11** Write `src/core/rotation.test.js`: cover all six rotation test scenarios listed in `design.md`, including the 1 000-iteration weight distribution check.  
  _Refs: design.md testing strategy_

- [ ] **T-12** Verify `node --test src/core/` passes with zero failures before proceeding to Phase 3.  
  _Refs: tech.md testing_

---

## Phase 3 — Seed data

- [ ] **T-13** Implement `assets/seed/seed.js`: export `seedIfEmpty()`. Define 8–10 fictional spooky `Member` records (names, `.ghost` TLD URLs, `seed: true`). For each member, draw a unique 468×60 banner onto an `OffscreenCanvas` (or a detached `<canvas>`) and store as a data-URL. Give each seed member a starting balance of 20 credits via ledger entries. Guard with a `gbe:members` existence check (idempotent).  
  _Refs: REQ-11.1, REQ-11.2, REQ-11.3, REQ-11.4_

---

## Phase 4 — CSS and assets

- [ ] **T-14** Create `assets/css/main.css`: define all `--gbe-*` custom properties, CSS reset, two-column → single-column responsive layout, section visibility classes (`.section--active`), card grid for the Crypt, and button/input base styles.  
  _Refs: product.md aesthetic guidelines, REQ-13.4_

- [ ] **T-15** Create `assets/css/crt.css`: scanline pseudo-element overlay (`.crt` class), CRT glow `@keyframes`, glow-pulse animation for `.glow-text`. Wrap all `@keyframes` and `animation` declarations in `@media (prefers-reduced-motion: no-preference)`.  
  _Refs: REQ-13.3, product.md aesthetic guidelines_

- [ ] **T-16** Create `assets/css/pixel.css`: `@import` Press Start 2P from Google Fonts; define `.pixel-text`, `.glow-text`, `.retro-border` utility classes.  
  _Refs: product.md aesthetic guidelines_

- [ ] **T-17** Create `assets/img/ghost.svg` and `assets/img/tombstone.svg` as inline SVG icons (simple, monochrome, usable at 32×32 and 48×48).  
  _Refs: REQ-07.3, REQ-08.3_

- [ ] **T-18** Create `assets/img/favicon.ico` (or `favicon.svg`) — a simple skull or ghost pixel art icon.  
  _Refs: product.md aesthetic guidelines_

---

## Phase 5 — UI components

- [ ] **T-19** Implement `src/ui/toast.js`: export `showToast(message, type = 'info')`. Renders a `<div role="status" aria-live="polite">` in a fixed overlay. Auto-removes after 3 s. No animation when `prefers-reduced-motion: reduce`.  
  _Refs: REQ-02.3, REQ-04.2, REQ-04.3, REQ-13.3_

- [ ] **T-20** Implement `src/ui/register.js`: render the registration form with fields for site name and URL. On submit, validate the URL prefix, call `uid()`, write `gbe:identity` and append to `gbe:members`, append 10 starter bonus ledger entries, dispatch `gbe:registered`. Show inline validation errors. If `gbe:identity` already exists, dispatch `gbe:registered` immediately without rendering the form.  
  _Refs: REQ-01.1, REQ-01.2, REQ-01.3, REQ-01.4, REQ-01.5_

- [ ] **T-21** Implement `src/ui/banner-upload.js`: `<input type="file" accept="image/png,image/gif,image/jpeg">`, load into `<img>`, validate 468×60 dimensions, convert to data-URL, check size, store `Banner` record, show preview, dispatch `gbe:bannerSaved`. Show dimension error when invalid; show size warning (non-blocking) when > 100 KB.  
  _Refs: REQ-02.1, REQ-02.2, REQ-02.3, REQ-02.4, REQ-02.5_

- [ ] **T-22** Implement `src/ui/banner-generator.js`: four canvas templates (tombstone, haunted house, ghost, jack-o'-lantern), template selector, site name and tagline text inputs, live 468×60 canvas preview, ARIA label on canvas, "Use this banner" button with `toDataURL` try/catch, dispatch `gbe:bannerSaved`.  
  _Refs: REQ-03.1, REQ-03.2, REQ-03.3, REQ-03.4, REQ-03.5_

- [ ] **T-23** Implement `src/ui/snippet.js`: render the embed snippet in a `<textarea readonly>`, "Copy" button using `navigator.clipboard.writeText()` with `textarea.select()` fallback, success toast, link to `embed.html`.  
  _Refs: REQ-04.1, REQ-04.2, REQ-04.3, REQ-04.4_

- [ ] **T-24** Implement `src/ui/dashboard.js`: read events and ledger, compute impressions served, impressions received, clicks, CTR (formatted as `x.xx%`), credit balance; render counters; draw a 7-day `<canvas>` bar chart; show tombstone empty state when no events exist; re-render on `gbe:stateChanged`; skip chart animation when reduced-motion.  
  _Refs: REQ-07.1, REQ-07.2, REQ-07.3, REQ-07.4, REQ-07.5_

- [ ] **T-25** Implement `src/ui/crypt.js`: read members and banners, render card grid sorted by `registeredAt` descending, tombstone placeholder with ARIA label for missing banners, badge for seed sites.  
  _Refs: REQ-08.1, REQ-08.2, REQ-08.3, REQ-08.4_

- [ ] **T-26** Implement `src/ui/webring.js`: read members and `gbe:webringSeed`, "Next" and "Previous" buttons with wrap-around logic, display position indicator, disable buttons and show ghost message when only one member.  
  _Refs: REQ-09.1, REQ-09.2, REQ-09.3, REQ-09.4_

- [ ] **T-27** Implement `src/ui/rotation-widget.js`: read `gbe:identity`, call `selectBanner()`, render `<a><img aria-label="..."></a>`, append impression event, persist updated ledger; return placeholder when no candidates.  
  _Refs: REQ-05.1–REQ-05.5, REQ-12.1, REQ-12.2, REQ-12.4_

---

## Phase 6 — Settings (data portability)

- [ ] **T-28** Implement the `#settings` section UI: "Export data" button (calls `exportAll()`, triggers download), "Import data" file input (reads JSON, calls `migrate()`, calls `importAll()`, dispatches `gbe:stateChanged`), "Reset all data" button (shows `window.confirm()` dialog, calls `clearAllKeys()`, reloads to `#register`). Handle future-version import warning toast.  
  _Refs: REQ-10.1, REQ-10.2, REQ-10.3, REQ-10.4_

---

## Phase 7 — Page shells

- [ ] **T-29** Create `index.html`: link all three CSS files, load Press Start 2P, define five `<section>` elements (`#register`, `#dashboard`, `#crypt`, `#webring`, `#settings`) with `hidden` attribute, navigation bar with keyboard-accessible links, `<script type="module">` app shell that calls `seedIfEmpty()`, reads `gbe:identity`, shows the correct initial section, wires hash-change navigation and `gbe:registered` / `gbe:stateChanged` events.  
  _Refs: REQ-01.3, REQ-13.1, REQ-13.2, structure.md page structure_

- [ ] **T-30** Create `embed.html`: self-contained page with mock host-site layout, rotation widget in the 468×60 slot (ARIA role and label per REQ-12.4), raw snippet in a `<pre>` element below, link back to `index.html`. Load only `crt.css` and `main.css`.  
  _Refs: REQ-12.1, REQ-12.2, REQ-12.3, REQ-12.4_

---

## Phase 8 — Documentation and cleanup

- [ ] **T-31** Write `README.md` covering all seven sections listed in `structure.md`: project description, local run instructions, GitHub Pages deploy, embed snippet, `node --test` instructions, export/import/reset, and license (MIT).  
  _Refs: structure.md README requirements_

- [ ] **T-32** Final accessibility pass: verify Tab order on all sections, add missing `aria-label` attributes, check color contrast with browser DevTools, confirm CRT animations are suppressed under `prefers-reduced-motion: reduce`.  
  _Refs: REQ-13.1, REQ-13.2, REQ-13.3, REQ-13.4_

- [ ] **T-33** Final test run: `node --test src/core/` must report zero failures. Fix any regressions introduced during Phase 5–7.  
  _Refs: tech.md testing_

- [ ] **T-34** Smoke-test on GitHub Pages: deploy to a `gh-pages` branch or repo root, open `index.html` and `embed.html` in Chrome and Firefox, verify no console errors, confirm the rotation widget displays a banner, confirm the embed snippet copies correctly.  
  _Refs: tech.md deployment_
