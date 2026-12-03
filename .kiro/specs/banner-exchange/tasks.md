# Ghost Banner Exchange — Implementation Tasks

Each task references the requirement numbers it satisfies. Complete tasks in order within each phase; tasks in different phases are independent and may be parallelised where the dependency graph allows.

---

## Phase 1 — Foundation

- [x] **T-01** Create the repository directory structure as defined in `structure.md`: `src/core/`, `src/lib/`, `src/ui/`, `assets/css/`, `assets/img/`, `assets/seed/`, `.kiro/`.  
  _Refs: structure.md_

- [x] **T-02** Implement `src/lib/constants.js`: export `SCHEMA_VERSION = 1`, all `gbe:*` storage key strings, `EVENT_CAP = 10_000`, `BANNER_WIDTH = 468`, `BANNER_HEIGHT = 60`, `BANNER_SIZE_WARN_BYTES = 100_000`, `STARTER_CREDITS = 10`.  
  _Refs: REQ-01.4, REQ-02.3, REQ-05.6, tech.md_

- [x] **T-03** Implement `src/lib/uid.js`: export `uid()` — returns `crypto.randomUUID()` when available, falls back to a `Date.now().toString(36) + Math.random().toString(36).slice(2)` string.  
  _Refs: tech.md_

- [x] **T-04** Implement `src/lib/date.js`: export `formatDate(ts)` returning `YYYY-MM-DD` string, and `startOfDay(ts)` returning the Unix timestamp for midnight of the given date (UTC).  
  _Refs: REQ-07.2_

- [x] **T-05** Implement `src/lib/storage.js`: export `readKey(key, fallback)` (try/catch, JSON.parse, return fallback on error), `writeKey(key, value)` (JSON.stringify, catch QuotaExceededError and dispatch a `gbe:storageError` CustomEvent), `clearAllKeys()` (removes all `gbe:*` keys), `exportAll()` (returns a plain object of all `gbe:*` keys), `importAll(data)` (writes all keys from the object).  
  _Refs: REQ-10.1, REQ-10.2, REQ-10.4, tech.md error handling_

---

## Phase 2 — Core logic

- [x] **T-06** Implement `src/core/schema.js`: export the `Identity`, `Member`, `Banner`, `LedgerEntry`, `ImpressionEvent` factory functions (plain objects, documented shapes), `CURRENT_VERSION`, and `migrate(rawData, currentVersion)` with the v1 baseline no-op migration. Handle future-version data by returning a `{ data, warning }` object.  
  _Refs: REQ-10.2, REQ-10.3, tech.md data model_

- [x] **T-07** Implement `src/core/ledger.js`: export `getBalance(ledger, siteId)`, `appendEntry(ledger, { siteId, type, amount, reason })`. Both functions must be pure (no side effects, return new arrays/values). Export `weightForSite(ledger, siteId)` = `Math.max(1, getBalance(ledger, siteId))`.  
  _Refs: REQ-05.2, REQ-05.3, tech.md credit ledger rules_

- [x] **T-08** Implement `src/core/rotation.js`: export `selectBanner(members, banners, ledger, requestingSiteId)` as described in `design.md`. Pure function; returns `{ banner, updatedLedger }`. When no candidates exist, return `{ banner: null, updatedLedger: ledger }`.  
  _Refs: REQ-05.1, REQ-05.2, REQ-05.3, REQ-05.4_

- [x] **T-09** Implement `src/core/events.js`: export `appendEvent(events, { bannerSiteId, hostSiteId, type })` (pure, enforces `EVENT_CAP` via FIFO slice), and `filterByDay(events, isoDate)` returning events whose `ts` falls within the given UTC day.  
  _Refs: REQ-05.5, REQ-05.6, REQ-06.1_

- [x] **T-10** Write `src/core/ledger.test.js`: cover all seven ledger test scenarios listed in `design.md`. Use Node.js built-in `assert` and `test`/`describe` from `node:test`.  
  _Refs: design.md testing strategy_

- [x] **T-11** Write `src/core/rotation.test.js`: cover all six rotation test scenarios listed in `design.md`, including the 1 000-iteration weight distribution check.  
  _Refs: design.md testing strategy_

- [x] **T-12** Verify `node --test src/core/` passes with zero failures before proceeding to Phase 3.  
  _Refs: tech.md testing_

---

## Phase 3 — Seed data

- [x] **T-13** Implement `assets/seed/seed.js`: export `seedIfEmpty()`. Define 8–10 fictional spooky `Member` records (names, `.ghost` TLD URLs, `seed: true`). For each member, draw a unique 468×60 banner onto an `OffscreenCanvas` (or a detached `<canvas>`) and store as a data-URL. Give each seed member a starting balance of 20 credits via ledger entries. Guard with a `gbe:members` existence check (idempotent).  
  _Refs: REQ-11.1, REQ-11.2, REQ-11.3, REQ-11.4_

---

## Phase 4 — CSS and assets

- [x] **T-14** Create `assets/css/main.css`: define all `--gbe-*` custom properties, CSS reset, two-column → single-column responsive layout, section visibility classes (`.section--active`), card grid for the Crypt, and button/input base styles.  
  _Refs: product.md aesthetic guidelines, REQ-13.4_

- [x] **T-15** Create `assets/css/crt.css`: scanline pseudo-element overlay (`.crt` class), CRT glow `@keyframes`, glow-pulse animation for `.glow-text`. Wrap all `@keyframes` and `animation` declarations in `@media (prefers-reduced-motion: no-preference)`.  
  _Refs: REQ-13.3, product.md aesthetic guidelines_

- [x] **T-16** Create `assets/css/pixel.css`: `@import` Press Start 2P from Google Fonts; define `.pixel-text`, `.glow-text`, `.retro-border` utility classes.  
  _Refs: product.md aesthetic guidelines_

- [x] **T-17** Create `assets/img/ghost.svg` and `assets/img/tombstone.svg` as inline SVG icons (simple, monochrome, usable at 32×32 and 48×48).  
  _Refs: REQ-07.3, REQ-08.3_

- [x] **T-18** Create `assets/img/favicon.ico` (or `favicon.svg`) — a simple skull or ghost pixel art icon.  
  _Refs: product.md aesthetic guidelines_

---

## Phase 5 — UI components

- [x] **T-19** Implement `src/ui/toast.js`: export `showToast(message, type = 'info')`. Renders a `<div role="status" aria-live="polite">` in a fixed overlay. Auto-removes after 3 s. No animation when `prefers-reduced-motion: reduce`.  
  _Refs: REQ-02.3, REQ-04.2, REQ-04.3, REQ-13.3_

- [x] **T-20** Implement `src/ui/register.js`: render the registration form with fields for site name and URL. On submit, validate the URL prefix, call `uid()`, write `gbe:identity` and append to `gbe:members`, append 10 starter bonus ledger entries, dispatch `gbe:registered`. Show inline validation errors. If `gbe:identity` already exists, dispatch `gbe:registered` immediately without rendering the form.  
  _Refs: REQ-01.1, REQ-01.2, REQ-01.3, REQ-01.4, REQ-01.5_

- [x] **T-21** Implement `src/ui/banner-upload.js`: `<input type="file" accept="image/png,image/gif,image/jpeg">`, load into `<img>`, validate 468×60 dimensions, convert to data-URL, check size, store `Banner` record, show preview, dispatch `gbe:bannerSaved`. Show dimension error when invalid; show size warning (non-blocking) when > 100 KB.  
  _Refs: REQ-02.1, REQ-02.2, REQ-02.3, REQ-02.4, REQ-02.5_

- [x] **T-22** Implement `src/ui/banner-generator.js`: four canvas templates (tombstone, haunted house, ghost, jack-o'-lantern), template selector, site name and tagline text inputs, live 468×60 canvas preview, ARIA label on canvas, "Use this banner" button with `toDataURL` try/catch, dispatch `gbe:bannerSaved`.  
  _Refs: REQ-03.1, REQ-03.2, REQ-03.3, REQ-03.4, REQ-03.5_

- [x] **T-23** Implement `src/ui/snippet.js`: render the embed snippet in a `<textarea readonly>`, "Copy" button using `navigator.clipboard.writeText()` with `textarea.select()` fallback, success toast, link to `embed.html`.  
  _Refs: REQ-04.1, REQ-04.2, REQ-04.3, REQ-04.4_

- [x] **T-24** Implement `src/ui/dashboard.js`: read events and ledger, compute impressions served, impressions received, clicks, CTR (formatted as `x.xx%`), credit balance; render counters; draw a 7-day `<canvas>` bar chart; show tombstone empty state when no events exist; re-render on `gbe:stateChanged`; skip chart animation when reduced-motion.  
  _Refs: REQ-07.1, REQ-07.2, REQ-07.3, REQ-07.4, REQ-07.5_

- [x] **T-25** Implement `src/ui/crypt.js`: read members and banners, render card grid sorted by `registeredAt` descending, tombstone placeholder with ARIA label for missing banners, badge for seed sites.  
  _Refs: REQ-08.1, REQ-08.2, REQ-08.3, REQ-08.4_

- [x] **T-26** Implement `src/ui/webring.js`: read members and `gbe:webringSeed`, "Next" and "Previous" buttons with wrap-around logic, display position indicator, disable buttons and show ghost message when only one member.  
  _Refs: REQ-09.1, REQ-09.2, REQ-09.3, REQ-09.4_

- [x] **T-27** Implement `src/ui/rotation-widget.js`: read `gbe:identity`, call `selectBanner()`, render `<a><img aria-label="..."></a>`, append impression event, persist updated ledger; return placeholder when no candidates.  
  _Refs: REQ-05.1–REQ-05.5, REQ-12.1, REQ-12.2, REQ-12.4_

---

## Phase 6 — Settings (data portability)

- [x] **T-28** Implement the `#settings` section UI: "Export data" button (calls `exportAll()`, triggers download), "Import data" file input (reads JSON, calls `migrate()`, calls `importAll()`, dispatches `gbe:stateChanged`), "Reset all data" button (shows `window.confirm()` dialog, calls `clearAllKeys()`, reloads to `#register`). Handle future-version import warning toast.  
  _Refs: REQ-10.1, REQ-10.2, REQ-10.3, REQ-10.4_

---

## Phase 7 — Page shells

- [x] **T-29** Create `index.html`: link all three CSS files, load Press Start 2P, define five `<section>` elements (`#register`, `#dashboard`, `#crypt`, `#webring`, `#settings`) with `hidden` attribute, navigation bar with keyboard-accessible links, `<script type="module">` app shell that calls `seedIfEmpty()`, reads `gbe:identity`, shows the correct initial section, wires hash-change navigation and `gbe:registered` / `gbe:stateChanged` events.  
  _Refs: REQ-01.3, REQ-13.1, REQ-13.2, structure.md page structure_

- [x] **T-30** Create `embed.html`: self-contained page with mock host-site layout, rotation widget in the 468×60 slot (ARIA role and label per REQ-12.4), raw snippet in a `<pre>` element below, link back to `index.html`. Load only `crt.css` and `main.css`.  
  _Refs: REQ-12.1, REQ-12.2, REQ-12.3, REQ-12.4_

---

## Phase 8 — Documentation and cleanup

- [ ] **T-31** Write `README.md` covering all seven sections listed in `structure.md`: project description, local run instructions, GitHub Pages deploy, embed snippet, `node --test` instructions, export/import/reset, and license (MIT).  
  _Refs: structure.md README requirements_

- [x] **T-32** Final accessibility pass: verify Tab order on all sections, add missing `aria-label` attributes, check color contrast with browser DevTools, confirm CRT animations are suppressed under `prefers-reduced-motion: reduce`.  
  _Refs: REQ-13.1, REQ-13.2, REQ-13.3, REQ-13.4_

- [x] **T-33** Final test run: `node --test src/core/` must report zero failures. Fix any regressions introduced during Phase 5–7.  
  _Refs: tech.md testing_

- [ ] **T-34** Smoke-test on GitHub Pages: deploy to a `gh-pages` branch or repo root, open `index.html` and `embed.html` in Chrome and Firefox, verify no console errors, confirm the rotation widget displays a banner, confirm the embed snippet copies correctly.  
  _Refs: tech.md deployment_

---

## Phase 9 — Polish, bug-fixes, and new features

- [x] **T-35** Fix B3: replace the 10 × amount-1 starter-bonus ledger loop in `src/ui/register.js` with a single `appendEntry` call of amount 10. Update `REQ-01.4` to match. No test changes needed (tests use `appendEntry` directly and are unaffected).  
  _Refs: REQ-14.8_

- [x] **T-36** Fix B1 + B4: refactor `src/ui/dashboard.js` so `initDashboard` only renders the stats area into a dedicated `#dashboard-stats` div (never overwrites the outer section), always renders the 7-day chart (zeros allowed), adds a "Your Banner" preview block, and adds the Network Activity mini-feed (last 6 events with site names).  
  _Refs: REQ-07.2, REQ-07.3, REQ-14.9, REQ-14.11_

- [x] **T-37** Fix B2: add `min-height: 100%` to `html` and `background: var(--gbe-bg)` to `html` and `body` with `background-attachment: fixed` so the dark gradient covers the full scroll height on all pages.  
  _Refs: product.md aesthetic guidelines_

- [x] **T-38** Fix B5: update the footer in `index.html` and `embed.html` — set "Kiroween 2026" `href` to `https://kiroween.devpost.com/`, add "by JC ADS" credit text, and add a GitHub link with `href="https://github.com/jociaperalta1-beep/ghost-banner-exchange"`.  
  _Refs: REQ-14.14_

- [x] **T-39** Implement F1 + F2: add a `#home` landing section to `index.html` as the default view (nav item first, label "🏚 Home"). Render: glowing title, subtitle, origin story, live iframe banner widget (4 s rotation, fade), live network stats tiles, 3-step how-it-works, two CTA buttons, and a "Recently risen" strip. Unregistered users may view `#home`, `#crypt`, and `#webring` without being redirected.  
  _Refs: REQ-14.1–REQ-14.7_

- [x] **T-40** Implement F3: update `widget.html` and `src/ui/rotation-widget.js` — auto-rotate every 6 seconds with a CSS fade transition (disabled under `prefers-reduced-motion`); each rotation records a new impression and credit transaction. Accept `?rotate=0` to disable the timer.  
  _Refs: REQ-14.10_

- [x] **T-41** Implement F5: update `src/ui/crypt.js` — show each member's banner as a clickable link (records a click event on click), display credit balance, add a "Visit" link, and add a search input that filters cards by site name in real time.  
  _Refs: REQ-14.12_

- [x] **T-42** Implement F6: update `assets/css/main.css` — at 390 px the nav becomes a horizontal scroll row (`overflow-x: auto; white-space: nowrap; flex-wrap: nowrap`); stat tiles go 2-per-row; banner images scale to `width: 100%; height: auto`; ensure no `overflow-x` on the page body at that width. Also create `src/ui/home.js` for the landing section logic (network stats, recently risen strip).  
  _Refs: REQ-14.13_

---

## Phase 10 — Economics fix and polish

- [x] **T-43** Fix C1 — Inverted credit flow: write tests first, then correct `src/core/rotation.js` so the **host site** (the one serving the banner) earns 1 credit and the **banner owner** spends 1 credit per impression. This matches the stated exchange rule: "display another member's banner → earn a credit." Confirm all `node --test` assertions pass after the fix.  
  _Refs: REQ-05.2, REQ-05.3, tech.md credit ledger rules_

- [x] **T-44** Fix C2 — Broken seed banner images: audit `assets/seed/seed.js` and confirm it generates valid 468×60 data-URL banners for all 8–10 seed members. Each member must have at least one `Banner` record with a non-empty `imageData` string. Add a guard that skips `OffscreenCanvas` when it is unavailable (e.g. in older browsers) and falls back to a solid-colour SVG data-URL.  
  _Refs: REQ-11.2, REQ-11.3_

- [x] **T-45** Fix C3 — Seeded 7-day history: extend `assets/seed/seed.js` so it also inserts synthetic `ImpressionEvent` records spread across the past 7 days for the seed members. This gives the 7-day chart non-zero bars immediately after first load, making the demo credible.  
  _Refs: REQ-11.4, REQ-07.2_

- [x] **T-46** Fix C4 — Full-height background: add `min-height: 100%` to `html` and ensure `background: var(--gbe-bg)` with `background-attachment: fixed` is applied to both `html` and `body` in `assets/css/main.css`, so the dark gradient covers the full scroll height rather than stopping mid-page.  
  _Refs: product.md aesthetic guidelines_

- [x] **T-47** Fix C5 — `package.json` + `npm test` + hook command: verify `package.json` has `"type": "module"` and a `"test"` script of `"node --test src/core/*.test.js"`. Confirm the `.kiro/hooks/run-tests-on-core-save.kiro.hook` references `npm test` (or the equivalent glob command). Run `npm test` and confirm zero failures.  
  _Refs: tech.md testing_

- [x] **T-48** Polish — Dashboard `formatLedgerReason` + Webring banner: (a) define `formatLedgerReason(type, reason)` in `src/ui/dashboard.js` mapping `starter_bonus` → "Starter bonus", `banner_displayed` → "Banner displayed on your site", `banner_shown_elsewhere` → "Your banner shown elsewhere", and anything else → reason with underscores replaced by spaces; show ledger type as "▲ Earn +N" / "▼ Spend -N". (b) Update `src/ui/webring.js` to display the current member's 468×60 banner (clickable, records a click event the same way the Crypt does) above the site name in the webring box. Run `node --check` on all files in `src/` and `assets/seed/` to verify syntax.  
  _Refs: REQ-07.4, REQ-09.2_
