# ☠ Ghost Banner Exchange

**The 1990s banner exchange, raised from the dead.** Register your site, make a 468×60 banner, paste one snippet, and trade impressions with other small sites at a classic **1:1 ratio** — just like LinkExchange in 1996. Runs 100% in your browser: no server, no tracking, no build step.

Kiroween 2026 entry · Category: **Resurrection** · Built with [Kiro](https://kiro.dev) · by **JC ADS**

- 🕸 **Live app:** https://jociaperalta1-beep.github.io/ghost-banner-exchange/
- 🎬 **Demo video:** https://youtu.be/G8mT9t8VqfI

![Landing page](docs/screenshots/home.png)

## What it does

| Feature | Details |
|---|---|
| Register your site | Name + URL, 10 starter credits |
| Banner upload | PNG / GIF / JPEG, validated to exactly 468×60 |
| Banner generator | Canvas-drawn banners: tombstone, haunted house, ghost, jack-o'-lantern templates, 4 palettes, custom tagline |
| Embed snippet | One `<iframe>` pointing at `widget.html?host=<siteId>`, copy button, live preview on a mock member site (`embed.html`) |
| 1:1 credit economy | Showing a banner on your site **earns 1 credit**; each time your banner is shown elsewhere it **spends 1 credit** |
| Rotation engine | Weighted by credit balance, never shows a member their own banner, auto-rotates every 6 s |
| Stats dashboard | Credits, banners shown on your site, your banner's impressions, clicks, CTR, 7-day chart, network activity feed, last 10 ledger entries, "Haunt the network" traffic simulation (clearly labelled) |
| The Crypt | Searchable member directory with clickable banners |
| Webring | Previous / next haunted site |
| Your data | Versioned localStorage schema, export / import JSON, reset |
| Retro + accessible | Pixel fonts, CRT scanlines, marquee, 88×31 buttons — all motion disabled under `prefers-reduced-motion`; keyboard navigation and ARIA labels; mobile-friendly |

![Dashboard](docs/screenshots/dashboard.png)
![Banner generator](docs/screenshots/generator.png)
![Embed preview](docs/screenshots/embed.png)
![The Crypt](docs/screenshots/crypt.png)

## Run it locally

It's a static site. Any static server works (ES modules need `http://`, not `file://`):

```bash
git clone https://github.com/jociaperalta1-beep/ghost-banner-exchange.git
cd ghost-banner-exchange
python3 -m http.server 8080   # or: npx serve .
# open http://localhost:8080
```

Demo seed data (fictional spooky sites, banners and a week of traffic) is generated on first visit. Use **Settings → Reset** to start over.

## Deploy to GitHub Pages

Settings → Pages → *Deploy from a branch* → `main` / `(root)`. The `.nojekyll` file makes Pages serve everything as-is. The embed snippet computes its base URL at runtime, so it works on any host or sub-path.

## Embed snippet

```html
<!-- Ghost Banner Exchange -->
<iframe src="https://jociaperalta1-beep.github.io/ghost-banner-exchange/widget.html?host=YOUR_SITE_ID"
        width="468" height="60" style="border:none;display:block;max-width:100%"
        title="Ghost Banner Exchange" loading="lazy"></iframe>
```

> **How a serverless exchange works:** the widget is served from the same origin as the app, so it shares the app's localStorage — the whole network (members, banners, ledger, events) lives in that browser. This keeps the project free to host and private by default; the pure `src/core` ledger and rotation modules are ready to sit behind a real backend later.

## Tests

```bash
npm test          # = node --test src/core/*.test.js
```

Covers the append-only credit ledger and the weighted rotation engine (no self-serving, 1:1 earn/spend, balance never negative, weight distribution).

## Project structure

```
index.html  embed.html  widget.html
src/core/   pure logic (ledger, rotation, events, schema) + tests — no DOM
src/lib/    storage, ids, dates, constants
src/ui/     DOM components (home, register, upload, generator, snippet, dashboard, crypt, webring, settings, widget)
assets/     css (main, crt, pixel), fonts (self-hosted), img, seed data
.kiro/      steering, specs, hooks
```

## How Kiro was used

This project was built spec-first with **Kiro** (Kiro CLI, logged in with an AWS Builder ID). Everything is committed in [`/.kiro`](.kiro):

- **Steering** — [`product.md`](.kiro/steering/product.md), [`tech.md`](.kiro/steering/tech.md), [`structure.md`](.kiro/steering/structure.md) (`inclusion: always`): vision and 90s-haunted aesthetic; hard constraints (static vanilla ES modules, no build, localStorage, GitHub Pages); layering rules (`src/core` has no DOM and is testable with `node --test`).
- **Spec** — [`.kiro/specs/banner-exchange/`](.kiro/specs/banner-exchange): `requirements.md` (user stories + acceptance criteria in **EARS** notation), `design.md` (data model, ledger and rotation algorithms, error handling, testing strategy, decisions log), `tasks.md` (numbered tasks, each traced to requirements, ticked off by the agent).
- **Agent sessions** — Kiro generated the steering and spec from our brief, then implemented the task list phase by phase (core + tests → seed → CSS → UI → settings → pages). Browser testing results were fed back *into the spec* as new requirements/tasks (landing page, live rotation, mobile nav, and a fix for an inverted credit flow), which Kiro then implemented. Commits prefixed `Kiro:` are those sessions.
- **Hooks** — [`.kiro/hooks/`](.kiro/hooks): run the core unit tests whenever `src/core/**` is saved; review README/spec drift whenever `tasks.md` changes. These are Kiro IDE agent hooks; during the headless Kiro CLI sessions the agent ran `npm test` itself after each phase, and the hooks fire when the repo is opened in the Kiro IDE.

Human work (JC ADS): the idea and product brief, browser QA, bug reports written back into the spec, self-hosting the fonts, this README, and the demo video.

## License

[MIT](LICENSE) © 2026 JC ADS. Fonts: Press Start 2P and VT323, SIL Open Font License 1.1. All demo sites are fictional.
