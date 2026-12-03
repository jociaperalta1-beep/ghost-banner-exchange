---
inclusion: always
---

# Ghost Banner Exchange — Repository Structure Steering

## Directory layout

```
ghost-banner-exchange/
├── index.html                  # App shell — registration, dashboard, crypt, webring
├── embed.html                  # Standalone embed preview (simulates a member site)
├── README.md                   # Setup, embed snippet docs, test instructions
│
├── src/
│   ├── core/                   # Pure logic — no DOM, no localStorage direct calls
│   │   ├── ledger.js           # Credit ledger: append, balance, validate
│   │   ├── rotation.js         # Weighted random banner selection engine
│   │   ├── events.js           # Impression/click event helpers and FIFO cap logic
│   │   ├── schema.js           # Data types, schema version, migration runners
│   │   ├── ledger.test.js      # node --test unit tests for ledger
│   │   └── rotation.test.js    # node --test unit tests for rotation engine
│   │
│   ├── lib/                    # Shared utilities (pure or lightly DOM-coupled)
│   │   ├── storage.js          # localStorage read/write wrappers with try/catch
│   │   ├── uid.js              # Deterministic / random ID generation
│   │   ├── date.js             # Date formatting helpers
│   │   └── constants.js        # App-wide constants (schema version, storage keys, limits)
│   │
│   └── ui/                     # DOM components and page controllers
│       ├── register.js         # Site registration form component
│       ├── banner-upload.js    # File upload + preview component
│       ├── banner-generator.js # Canvas-based in-browser banner generator
│       ├── snippet.js          # Embed snippet display + copy-to-clipboard
│       ├── dashboard.js        # Stats dashboard (chart, counters, credit balance)
│       ├── crypt.js            # Crypt directory listing component
│       ├── webring.js          # Webring "Next haunted site" navigation
│       ├── rotation-widget.js  # The embedded banner display widget (used in embed.html)
│       └── toast.js            # Lightweight toast / notification system
│
├── assets/
│   ├── css/
│   │   ├── main.css            # Global styles, CSS custom properties, layout
│   │   ├── crt.css             # Scanline overlay, CRT glow keyframes
│   │   └── pixel.css           # Pixel font imports, retro typography utilities
│   ├── img/
│   │   ├── ghost.svg           # Ghost icon (empty states, navigation)
│   │   ├── tombstone.svg       # Tombstone icon (empty member slots)
│   │   └── favicon.ico         # Skull favicon
│   └── seed/
│       └── seed.js             # Seed data: 8–10 fictional spooky sites + banners
│
└── .kiro/
    ├── steering/
    │   ├── product.md
    │   ├── tech.md
    │   └── structure.md        # (this file)
    ├── specs/
    │   └── banner-exchange/
    │       ├── requirements.md
    │       ├── design.md
    │       └── tasks.md
    └── hooks/
        ├── run-tests-on-core-save.kiro.hook
        └── sync-readme-on-tasks-change.kiro.hook
```

## File placement rules

- **`src/core/`** — zero DOM dependencies. Any file here must be importable by `node --test` without a jsdom shim.
- **`src/lib/`** — utilities that may reference browser globals (e.g. `localStorage`) but contain no rendering logic and no direct HTML manipulation.
- **`src/ui/`** — everything that touches `document`, `HTMLElement`, or `CanvasRenderingContext2D`. Never imported by `src/core/`.
- **`assets/`** — static assets only; no JavaScript logic.
- **`assets/seed/seed.js`** — seed data module; may be imported by the app at first-run to populate localStorage. Must be idempotent (checks schema version key before writing).

## Naming conventions

- Files: `kebab-case.js` / `kebab-case.css`.
- ES module exports: named exports preferred over default exports (aids tree-shaking readability and explicit imports).
- Storage keys: always prefixed `gbe:` (defined in `src/lib/constants.js`).
- IDs (siteId, bannerId, etc.): `crypto.randomUUID()` where available, fallback to a timestamp+random hex string.
- CSS custom properties: `--gbe-*` prefix (e.g. `--gbe-red`, `--gbe-glow`).

## Import path rules

- All imports use **relative paths with `.js` extension** (required for native ES modules in browsers).
- No bare specifiers, no import maps (keeps zero-build-step constraint).
- Cross-layer imports follow the dependency arrow: `ui` → `lib` → `core`. `core` imports nothing outside itself.

## Page structure

`index.html` renders a single-page app with section-based navigation (hash routing or CSS show/hide). Sections:
1. `#register` — registration and banner setup
2. `#dashboard` — stats and credit balance
3. `#crypt` — member directory
4. `#webring` — webring navigator
5. `#settings` — export / import / reset

`embed.html` is a self-contained page that:
- Loads `src/ui/rotation-widget.js`
- Displays a sample host-site layout with the exchange widget in the banner slot
- Shows the raw embed snippet below the preview

## README requirements

The README must include:
1. Project description and screenshot (or animated GIF)
2. How to run locally (just open `index.html` in a browser)
3. How to deploy to GitHub Pages
4. The embed snippet with copy instructions
5. How to run unit tests (`node --test src/core/`)
6. Data export/import/reset instructions
7. License
