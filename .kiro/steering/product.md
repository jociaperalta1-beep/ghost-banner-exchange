---
inclusion: always
---

# Ghost Banner Exchange — Product Steering

## Project identity

**Name:** Ghost Banner Exchange  
**Hackathon:** Kiroween 2026 (category: Resurrection)  
**Author:** JC ADS  
**Tagline:** *Bringing the dead back — one banner at a time.*

Ghost Banner Exchange is a full resurrection of the 1990s web banner exchange (in the spirit of LinkExchange) for small, independent websites. The aesthetic is unapologetically retro-Halloween: pixel fonts, CRT glow, scanlines, tombstones, ghosts, and a web-ring soul. Everything runs in the browser with zero server requirements.

## Audience

Small personal and hobby website owners who want to grow their audience through reciprocal banner display, served with a heavy dose of nostalgia and spooky charm.

## Core value loop

1. **Register** a site and upload or generate a 468×60 banner.
2. **Embed** the provided HTML/JS snippet on your site.
3. **Earn credits** every time you display another member's banner (1 impression shown = 1 credit earned).
4. **Spend credits** when your banner is displayed on another member's site (1 credit spent per impression served).
5. **Track performance** via the stats dashboard and iterate.

## Features

- **Banner upload or in-browser generation** via a canvas-based generator with spooky templates.
- **Haunted rotation engine** — credit-weighted banner selection; never serves a member their own banner.
- **Click tracking** with CTR reporting.
- **Stats dashboard** — impressions shown, impressions received, clicks, CTR, credit balance, 7-day chart.
- **Crypt directory** — public listing of all member sites.
- **Webring navigation** — "Next haunted site" button for sequential member traversal.
- **Demo seed data** — 8–10 fictional spooky sites with pre-generated banners for instant demonstration.
- **Embed preview page** (`embed.html`) — simulates a real member site serving the exchange.
- **Data portability** — export/import full state as JSON; manual reset with confirmation.

## Non-goals

- No server, no backend, no build step.
- No user accounts beyond localStorage identity.
- No real payments or premium tiers.
- No third-party analytics or tracking SDKs.

## Aesthetic guidelines

- Pixel / bitmap fonts (e.g. Press Start 2P via Google Fonts).
- CRT scanline overlay and glow effects on banners and key UI elements.
- Color palette: deep blacks, blood reds (#8b0000, #cc0000), sickly greens (#00ff41), ghostly whites and grays.
- Tombstone and ghost iconography for empty states and navigation.
- Animations respect `prefers-reduced-motion`; all flicker/glow effects are disabled when the media query matches.
- Mobile-friendly responsive layout (single-column stacking on narrow viewports).

## Accessibility baseline

- All interactive elements reachable by keyboard.
- ARIA labels on icon-only controls and canvas elements.
- Sufficient color contrast for text (WCAG AA).
- Motion effects gated on `prefers-reduced-motion: no-preference`.
