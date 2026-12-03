# Ghost Banner Exchange — Requirements

## User Stories and Acceptance Criteria (EARS notation)

---

### Epic 1: Site Registration

**US-01** — As a small website owner, I want to register my site so I can join the exchange network.

- **REQ-01.1** WHEN a user submits the registration form with a site name, URL, and at least one banner, THE SYSTEM SHALL create a `Member` record and an `Identity` record in localStorage and transition the UI to the dashboard.
- **REQ-01.2** IF the submitted URL does not begin with `http://` or `https://`, THE SYSTEM SHALL display an inline validation error and SHALL NOT create the member record.
- **REQ-01.3** IF a registration already exists in localStorage, THE SYSTEM SHALL skip the registration section on load and go directly to the dashboard.
- **REQ-01.4** WHEN registration succeeds, THE SYSTEM SHALL credit the new member with 10 starter credits (append ONE `earn` ledger entry of amount 10, reason `"starter_bonus"` — see T-35).
- **REQ-01.5** THE SYSTEM SHALL display a generated `siteId` to the user after registration and include it in the embed snippet.

---

### Epic 2: Banner Upload

**US-02** — As a member, I want to upload a 468×60 banner image so my site is represented in the rotation.

- **REQ-02.1** WHEN a user selects an image file via the upload control, THE SYSTEM SHALL validate that the image is exactly 468 pixels wide and 60 pixels tall and display an error if the dimensions do not match.
- **REQ-02.2** WHEN a valid banner image is uploaded, THE SYSTEM SHALL store it as a data-URL in a `Banner` record and associate it with the member's `siteId`.
- **REQ-02.3** IF the data-URL representation of the banner exceeds 100 KB, THE SYSTEM SHALL display a size warning and prompt the user to use the in-browser generator instead, but SHALL still allow the upload to proceed.
- **REQ-02.4** THE SYSTEM SHALL accept PNG, GIF, and JPEG file types for upload.
- **REQ-02.5** WHEN a banner is saved, THE SYSTEM SHALL display a live preview of the banner at actual size (468×60).

---

### Epic 3: In-Browser Banner Generator

**US-03** — As a member, I want to generate a 468×60 banner in the browser using spooky templates so I can join without external tools.

- **REQ-03.1** THE SYSTEM SHALL provide at least four distinct spooky canvas templates: (1) tombstone, (2) haunted house, (3) ghost, (4) jack-o'-lantern.
- **REQ-03.2** WHEN a user selects a template, THE SYSTEM SHALL render it on a 468×60 canvas with the site name and a customizable tagline overlaid in a pixel font.
- **REQ-03.3** WHEN a user clicks "Use this banner", THE SYSTEM SHALL export the canvas as a PNG data-URL and store it as a `Banner` record.
- **REQ-03.4** IF the Canvas API throws a security error during `toDataURL()`, THE SYSTEM SHALL catch the error, display a user-facing message explaining the issue, and SHALL NOT crash or store a corrupt record.
- **REQ-03.5** WHILE the generator canvas is focused, THE SYSTEM SHALL provide an ARIA label describing the current template and site name so screen readers can announce the content.

---

### Epic 4: Embed Snippet

**US-04** — As a member, I want to get an HTML/JS snippet so I can place the exchange widget on my site.

- **REQ-04.1** WHEN a member's registration is complete, THE SYSTEM SHALL display a ready-to-copy embed snippet containing the member's `siteId` and the exchange script URL.
- **REQ-04.2** WHEN a user clicks the "Copy" button on the snippet, THE SYSTEM SHALL write the snippet text to the clipboard and display a confirmation toast.
- **REQ-04.3** IF the Clipboard API is unavailable, THE SYSTEM SHALL fall back to selecting the snippet text in the textarea so the user can copy manually, and SHALL display a fallback instruction message.
- **REQ-04.4** THE SYSTEM SHALL provide a link to `embed.html` as a live preview of how the widget looks on a host site.

---

### Epic 5: Rotation Engine

**US-05** — As the exchange network, I need a rotation engine that serves banners fairly and never shows a member their own banner.

- **REQ-05.1** WHEN the rotation engine is called with a `siteId`, THE SYSTEM SHALL exclude all banners belonging to that `siteId` from the candidate pool.
- **REQ-05.2** THE SYSTEM SHALL assign each candidate site a weight equal to its credit balance (minimum 1 per candidate only in the fallback path described in REQ-05.2a); the primary eligibility rule is that only members with `creditBalance >= 1` are weighted candidates. **REQ-05.2a** IF no candidate has a balance ≥ 1, THE SYSTEM SHALL fall back to all active members with banners (excluding the requester) at weight 1 each, so rotation never stalls on a broke network.
- **REQ-05.3** WHEN the rotation engine serves a banner on a host site, THE SYSTEM SHALL append an `earn` entry (amount 1, reason `"banner_displayed"`) to the **host site's** ledger and a `spend` entry (amount 1, reason `"banner_shown_elsewhere"`) to the **banner owner's** ledger in the same synchronous operation. IF the banner owner's balance is 0, THE SYSTEM SHALL skip the spend entry (balance floor: a site cannot go below 0). This is the classic 1:1 banner exchange mechanic: displaying another member's banner earns you 1 credit; having your banner displayed elsewhere costs you 1 credit.
- **REQ-05.4** IF the candidate pool is empty (only one member exists), THE SYSTEM SHALL return a placeholder "coming soon" banner and SHALL NOT modify the ledger.
- **REQ-05.5** WHEN an impression is served, THE SYSTEM SHALL append an `ImpressionEvent` record of type `"impression"` to the event log.
- **REQ-05.6** THE SYSTEM SHALL cap the event log at 10 000 entries, dropping the oldest entries first (FIFO) when the cap is exceeded.

---

### Epic 6: Click Tracking

**US-06** — As a member, I want clicks on my banner to be tracked so I can measure my CTR.

- **REQ-06.1** WHEN a user clicks a displayed banner, THE SYSTEM SHALL append an `ImpressionEvent` record of type `"click"` with the correct `bannerSiteId` and `hostSiteId`.
- **REQ-06.2** WHEN a banner is clicked, THE SYSTEM SHALL open the target site URL in a new browser tab.
- **REQ-06.3** THE SYSTEM SHALL record clicks without requiring any server round-trip; all click data is written to localStorage.

---

### Epic 7: Stats Dashboard

**US-07** — As a member, I want a stats dashboard so I can see how my banner is performing.

- **REQ-07.1** WHEN a member opens the dashboard, THE SYSTEM SHALL display: total impressions served by the member, total impressions of the member's banner received elsewhere, total clicks on the member's banner, CTR (clicks ÷ impressions received × 100, displayed as a percentage), and current credit balance.
- **REQ-07.2** THE SYSTEM SHALL display a 7-day chart showing daily impressions served and impressions received, rendered on a `<canvas>` element.
- **REQ-07.3** WHEN no events exist for the past 7 days, THE SYSTEM SHALL display a tombstone empty-state illustration with the message "No haunting recorded yet."
- **REQ-07.4** WHILE `prefers-reduced-motion` is active, THE SYSTEM SHALL render the chart without animated transitions.
- **REQ-07.5** THE SYSTEM SHALL update all dashboard figures without a page reload whenever a new event is appended.

---

### Epic 8: Crypt Directory

**US-08** — As a visitor, I want to browse the Crypt directory so I can discover member sites.

- **REQ-08.1** WHEN a user navigates to the Crypt section, THE SYSTEM SHALL display all active members as cards showing: site name, site URL (linked), banner preview, and current credit balance.
- **REQ-08.2** THE SYSTEM SHALL show seed members alongside registered members; seed data is loaded on first run if no members exist.
- **REQ-08.3** IF a member has no banner, THE SYSTEM SHALL display a tombstone placeholder in the banner slot with an ARIA label of "No banner uploaded".
- **REQ-08.4** THE SYSTEM SHALL sort the Crypt listing by registration date, newest first.

---

### Epic 9: Webring Navigation

**US-09** — As a visitor, I want a "Next haunted site" button so I can traverse member sites in sequence.

- **REQ-09.1** WHEN a user clicks "Next haunted site", THE SYSTEM SHALL advance the `webringSeed` cursor by 1 (wrapping around to 0 when it exceeds the member count) and open the next member's URL in a new tab.
- **REQ-09.2** WHEN a user clicks "Previous haunted site", THE SYSTEM SHALL decrement the cursor (wrapping to the last index) and open the previous member's URL in a new tab.
- **REQ-09.3** THE SYSTEM SHALL display the current position in the ring (e.g. "Site 3 of 9") next to the navigation buttons.
- **REQ-09.4** IF only one active member exists, THE SYSTEM SHALL disable both navigation buttons and display "You are the only ghost in the ring."

---

### Epic 10: Data Portability

**US-10** — As a member, I want to export, import, and reset my data so I can back up or start fresh.

- **REQ-10.1** WHEN a user clicks "Export data", THE SYSTEM SHALL serialize all `gbe:*` localStorage keys to a single JSON object and trigger a browser download of the file named `ghost-banner-exchange-backup-<ISO-date>.json`.
- **REQ-10.2** WHEN a user selects a JSON file for import, THE SYSTEM SHALL validate that the file contains a recognized `schemaVersion` field, then overwrite all `gbe:*` keys and reload the app state without a full page reload.
- **REQ-10.3** IF the imported file has a `schemaVersion` greater than the current app version, THE SYSTEM SHALL display a warning that the file was created by a newer version and may not be fully compatible, but SHALL still allow the import.
- **REQ-10.4** WHEN a user clicks "Reset all data", THE SYSTEM SHALL display a confirmation dialog before proceeding. IF the user confirms, THE SYSTEM SHALL remove all `gbe:*` keys from localStorage and reload the app to the registration screen.

---

### Epic 11: Seed Data

**US-11** — As a first-time user, I want seed data to be present so the exchange feels alive from the start.

- **REQ-11.1** WHEN the app loads and no `gbe:members` key exists, THE SYSTEM SHALL populate localStorage with 8–10 fictional spooky member records and corresponding banners generated via canvas.
- **REQ-11.2** THE SYSTEM SHALL ensure seed members each have a non-zero starting credit balance.
- **REQ-11.3** THE SYSTEM SHALL mark seed members with a property (`seed: true`) so they can be visually distinguished in the Crypt directory.
- **REQ-11.4** THE SYSTEM SHALL NOT re-seed if `gbe:members` already exists (idempotent seeding).

---

### Epic 12: Embed Preview Page

**US-12** — As a prospective member, I want to see a live preview of the exchange widget so I know what it looks like before embedding.

- **REQ-12.1** WHEN `embed.html` is opened, THE SYSTEM SHALL render a mock host-site layout with the rotation widget displayed in the standard 468×60 banner slot.
- **REQ-12.2** THE SYSTEM SHALL show a real banner from the rotation (using the seed data or existing members) in the preview.
- **REQ-12.3** THE SYSTEM SHALL display the raw embed snippet below the preview in a `<pre>` or `<textarea>` element.
- **REQ-12.4** THE SYSTEM SHALL label the widget area with ARIA role and label so screen readers announce it as "Ghost Banner Exchange widget".

---

### Epic 13: Accessibility

**US-13** — As a user with accessibility needs, I want the app to be fully keyboard-navigable and screen-reader friendly.

- **REQ-13.1** THE SYSTEM SHALL ensure all interactive elements (buttons, links, inputs, canvas controls) are reachable via Tab key in a logical order.
- **REQ-13.2** THE SYSTEM SHALL provide ARIA labels for all icon-only controls.
- **REQ-13.3** WHILE `prefers-reduced-motion: reduce` is active, THE SYSTEM SHALL disable all CSS keyframe animations and transitions, including CRT flicker, scanline animation, and glow pulses.
- **REQ-13.4** THE SYSTEM SHALL maintain WCAG AA contrast ratio (≥ 4.5:1) for all body text and ≥ 3:1 for large text and UI components.

---

### Epic 14: Landing Page

**US-14** — As a first-time visitor, I want a landing page that explains the exchange and shows it working, so I can decide whether to join without having to register first.

- **REQ-14.1** WHEN any visitor opens the app, THE SYSTEM SHALL display a `#home` section as the default landing view regardless of registration status, with a large glowing title "GHOST BANNER EXCHANGE", a subtitle "The 1990s banner exchange, raised from the dead.", and a brief origin story paragraph.
- **REQ-14.2** THE SYSTEM SHALL show a live rotating network banner on the landing page (via `widget.html` iframe, rotating every 4 seconds with a fade transition, or no transition under `prefers-reduced-motion: reduce`).
- **REQ-14.3** THE SYSTEM SHALL display four live network statistics tiles on the landing page: total members, total banners, total impressions, and total clicks, all computed from localStorage at render time.
- **REQ-14.4** THE SYSTEM SHALL show a 3-step "How it works" section: (1) Register your site, (2) Make a 468×60 banner, (3) Paste the snippet and earn 1 credit per banner shown.
- **REQ-14.5** THE SYSTEM SHALL show two CTA buttons on the landing page: "Raise your site from the dead" (navigates to `#register` for unregistered users, or `#dashboard` for registered users) and "Enter the Crypt" (navigates to `#crypt`).
- **REQ-14.6** THE SYSTEM SHALL display a "Recently risen" strip of up to 4 member banners at the bottom of the landing section.
- **REQ-14.7** WHEN the user is not registered, THE SYSTEM SHALL allow navigation to `#home`, `#crypt`, and `#webring` without requiring registration; ONLY `#dashboard` and `#settings` SHALL redirect to registration.
- **REQ-14.8** THE SYSTEM SHALL write one single `earn` ledger entry of amount 10 (reason `"starter_bonus"`) when a user registers, instead of ten separate entries of amount 1.
- **REQ-14.9** THE SYSTEM SHALL always render the 7-day dashboard chart with day labels and zero-height bars for days with no activity, rather than showing a tombstone empty-state.
- **REQ-14.10** WHEN `widget.html` is loaded with `?rotate=0` in the query string, THE SYSTEM SHALL disable the automatic banner rotation timer.
- **REQ-14.11** THE SYSTEM SHALL display a "Network activity" mini-feed on the dashboard showing the last 6 impression or click events with human-readable site names (e.g. "Pumpkin Patch Press shown on Midnight Pixel Diner").
- **REQ-14.12** THE SYSTEM SHALL display each member's banner (clickable, recording a click event), credit balance, and a "Visit" link on Crypt cards, with a search box that filters cards by site name.
- **REQ-14.13** AT 390px viewport width, the header navigation SHALL wrap into a horizontal scroll row; stat tiles SHALL stack two per row; banners SHALL scale to 100% width preserving the 468:60 aspect ratio; and the page SHALL have no horizontal scroll.
- **REQ-14.14** THE SYSTEM SHALL show a "by JC ADS" credit and a GitHub link (href `https://github.com/jociaperalta1-beep/ghost-banner-exchange`) in the footer; the "Kiroween 2026" link SHALL point to `https://kiroween.devpost.com/`.
