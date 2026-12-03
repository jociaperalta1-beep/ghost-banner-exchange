// Ghost Banner Exchange — seed data
// Exports seedIfEmpty() — idempotent (checks gbe:members before writing).
// Banner drawing uses OffscreenCanvas / detached <canvas>; all DOM use is
// guarded so this module loads safely under Node.js (for --test runs).

import { KEYS, SCHEMA_VERSION, STARTER_CREDITS } from '../../src/lib/constants.js';
import { readKey, writeKey } from '../../src/lib/storage.js';
import { uid } from '../../src/lib/uid.js';

// ── Seed member definitions ──────────────────────────────────────────────────

const SEED_SITES = [
  {
    siteName: 'The Haunted Gazette',
    siteUrl:  'https://haunted-gazette.ghost',
    tagline:  'All the news fit to haunt',
    palette:  { bg: '#1a0a2e', accent: '#cc00ff', text: '#e0d0ff' },
    template: 'ghost',
  },
  {
    siteName: "Mortimer's Curiosities",
    siteUrl:  'https://mortimers.ghost',
    tagline:  'Rare relics from beyond',
    palette:  { bg: '#0d1f0d', accent: '#39ff14', text: '#ccffcc' },
    template: 'tombstone',
  },
  {
    siteName: 'Pumpkin Patch Press',
    siteUrl:  'https://pumpkin-patch.ghost',
    tagline:  'Growing darkness since 1666',
    palette:  { bg: '#1f0f00', accent: '#ff7a00', text: '#ffe0b2' },
    template: 'jackolantern',
  },
  {
    siteName: 'The Cryptkeeper Blog',
    siteUrl:  'https://cryptkeeper.ghost',
    tagline:  'Stories from six feet under',
    palette:  { bg: '#0a0a1a', accent: '#8888ff', text: '#ccccff' },
    template: 'hauntedhouse',
  },
  {
    siteName: 'Wraithwatch Weekly',
    siteUrl:  'https://wraithwatch.ghost',
    tagline:  'Tracking spirits since 1888',
    palette:  { bg: '#1a1a0a', accent: '#ffff00', text: '#ffffcc' },
    template: 'ghost',
  },
  {
    siteName: 'Black Cat Bazaar',
    siteUrl:  'https://black-cat.ghost',
    tagline:  'Nine lives of deals',
    palette:  { bg: '#0a0a0a', accent: '#cc0000', text: '#ffcccc' },
    template: 'tombstone',
  },
  {
    siteName: 'Dr. Necro\'s Lab',
    siteUrl:  'https://drnecro.ghost',
    tagline:  'Science of the undead',
    palette:  { bg: '#001a00', accent: '#00ff88', text: '#ccffe8' },
    template: 'hauntedhouse',
  },
  {
    siteName: 'The Midnight Séance',
    siteUrl:  'https://midnight-seance.ghost',
    tagline:  'Contact the other side',
    palette:  { bg: '#10001f', accent: '#ff00cc', text: '#ffccf5' },
    template: 'jackolantern',
  },
  {
    siteName: 'Bone Collector\'s Corner',
    siteUrl:  'https://bone-collector.ghost',
    tagline:  'A skeleton in every closet',
    palette:  { bg: '#1f1a10', accent: '#ccaa00', text: '#fff0cc' },
    template: 'ghost',
  },
];

// ── Canvas drawing helpers ───────────────────────────────────────────────────

/**
 * Creates a 468×60 canvas (OffscreenCanvas if available, else detached <canvas>).
 * Returns null if neither is available (e.g. Node.js environment).
 */
function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(w, h);
  }
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

/**
 * Draws a simple ghost icon using canvas primitives.
 */
function drawGhostIcon(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, Math.PI, 0);
  ctx.lineTo(x + size, y + size);
  ctx.lineTo(x + size * 0.75, y + size * 0.8);
  ctx.lineTo(x + size * 0.5, y + size);
  ctx.lineTo(x + size * 0.25, y + size * 0.8);
  ctx.lineTo(x, y + size);
  ctx.closePath();
  ctx.fill();
  // Eyes
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(x + size * 0.35, y + size * 0.45, size * 0.08, 0, Math.PI * 2);
  ctx.arc(x + size * 0.65, y + size * 0.45, size * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws a tombstone icon.
 */
function drawTombstoneIcon(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [w / 2, w / 2, 2, 2]);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillText('R.I.P', x + w / 2 - 10, y + h * 0.6);
}

/**
 * Draws a jack-o'-lantern face.
 */
function drawJackOLanternIcon(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Face
  ctx.fillStyle = '#000';
  // Eyes (triangles)
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y - r * 0.1);
  ctx.lineTo(x - r * 0.2, y - r * 0.4);
  ctx.lineTo(x - r * 0.1, y - r * 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + r * 0.1, y - r * 0.1);
  ctx.lineTo(x + r * 0.3, y - r * 0.4);
  ctx.lineTo(x + r * 0.5, y - r * 0.1);
  ctx.fill();
  // Mouth
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r * 0.35, 0.2, Math.PI - 0.2);
  ctx.fill();
}

/**
 * Draws a haunted house silhouette.
 */
function drawHauntedHouseIcon(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  // House body
  ctx.fillRect(x + size * 0.1, y + size * 0.4, size * 0.8, size * 0.6);
  // Roof
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.4);
  ctx.lineTo(x + size * 0.5, y);
  ctx.lineTo(x + size, y + size * 0.4);
  ctx.closePath();
  ctx.fill();
  // Door
  ctx.fillStyle = '#000';
  ctx.fillRect(x + size * 0.38, y + size * 0.7, size * 0.24, size * 0.3);
  // Windows
  ctx.fillStyle = '#ffff00';
  ctx.fillRect(x + size * 0.15, y + size * 0.5, size * 0.2, size * 0.2);
  ctx.fillRect(x + size * 0.65, y + size * 0.5, size * 0.2, size * 0.2);
}

/**
 * Returns a data-URL string from an OffscreenCanvas or regular canvas.
 * Returns a 1×1 transparent PNG data-URL as fallback if neither works.
 */
async function canvasToDataURL(canvas) {
  if (typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas) {
    try {
      const blob = await canvas.convertToBlob({ type: 'image/png' });
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload  = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch {
      // fall through to synchronous path
    }
  }
  if (typeof canvas.toDataURL === 'function') {
    try { return canvas.toDataURL('image/png'); } catch { /* fall through */ }
  }
  // Minimal valid 1×1 transparent PNG (fallback, e.g. in Node without canvas)
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
}

/**
 * Renders one banner for a seed site definition.
 * Returns a data-URL string (or fallback PNG).
 */
async function renderSeedBanner(site) {
  const W = 468, H = 60;
  const canvas = makeCanvas(W, H);
  if (!canvas) {
    // Node.js environment — return a placeholder data-URL
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  }

  const ctx = canvas.getContext('2d');
  const { bg, accent, text } = site.palette;

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Icon area on the left
  const iconX = 4, iconY = 4, iconSize = H - 8;
  switch (site.template) {
    case 'ghost':
      drawGhostIcon(ctx, iconX, iconY, iconSize, accent);
      break;
    case 'tombstone':
      ctx.font = '8px monospace';
      drawTombstoneIcon(ctx, iconX, iconY + 4, iconSize * 0.7, iconSize * 0.85, accent);
      break;
    case 'jackolantern':
      drawJackOLanternIcon(ctx, iconX + iconSize / 2, iconY + iconSize / 2, iconSize / 2 - 2, accent);
      break;
    case 'hauntedhouse':
      drawHauntedHouseIcon(ctx, iconX, iconY, iconSize, accent);
      break;
  }

  // Scanline stripes overlay for retro feel
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < H; y += 2) {
    ctx.fillRect(0, y, W, 1);
  }

  // Border glow
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, W - 1, H - 1);

  // Site name
  ctx.fillStyle = accent;
  ctx.font = 'bold 11px monospace';
  ctx.fillText(site.siteName, iconSize + 14, 24);

  // Tagline
  ctx.fillStyle = text;
  ctx.font = '9px monospace';
  ctx.fillText(site.tagline, iconSize + 14, 42);

  return canvasToDataURL(canvas);
}

// ── Main export ──────────────────────────────────────────────────────────────

/**
 * Populates localStorage with seed data if no members exist yet.
 * Idempotent — does nothing if `gbe:members` already exists.
 */
export async function seedIfEmpty() {
  // Guard: only run in a browser environment
  if (typeof localStorage === 'undefined') return;

  const existing = readKey(KEYS.members, null);
  if (existing !== null) return; // already seeded

  const members = [];
  const banners = [];
  let   ledger  = readKey(KEYS.ledger, []);

  for (const site of SEED_SITES) {
    const siteId   = uid();
    const bannerId = uid();

    const imageData = await renderSeedBanner(site);

    const member = {
      siteId,
      siteName:     site.siteName,
      siteUrl:      site.siteUrl,
      bannerIds:    [bannerId],
      registeredAt: Date.now() - Math.floor(Math.random() * 7 * 86_400_000), // random past week
      active:       true,
      seed:         true,
    };

    const banner = {
      bannerId,
      siteId,
      imageData,
      width:     468,
      height:    60,
      createdAt: member.registeredAt,
    };

    members.push(member);
    banners.push(banner);

    // Give each seed member 20 starter credits
    for (let i = 0; i < 20; i++) {
      ledger = [...ledger, {
        entryId: uid(),
        siteId,
        type:    'earn',
        amount:  1,
        reason:  'seed_bonus',
        ts:      member.registeredAt,
      }];
    }
  }

  // ── Seed realistic history ───────────────────────────────────────────────
  // Generate ~300 impression events and ~12 click events spread over the last
  // 7 days between seed members (never self-impressions). Ledger entries follow
  // the corrected credit rule: host earns +1 (banner_displayed), owner spends 1
  // (banner_shown_elsewhere, skipped if owner balance is 0).

  const events = [];
  const now    = Date.now();
  const DAY_MS = 86_400_000;

  // Shuffle helper (Fisher-Yates)
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Collect member ids and a quick balance lookup (mutable for seeding only)
  const balances = Object.fromEntries(members.map(m => [m.siteId, 20]));

  // Helper to pick a random other member id
  function randomOther(exceptId) {
    const others = members.filter(m => m.siteId !== exceptId);
    return others[Math.floor(Math.random() * others.length)];
  }

  // Distribute ~300 impressions over 7 days
  const TOTAL_IMPRESSIONS = 300;
  for (let i = 0; i < TOTAL_IMPRESSIONS; i++) {
    // Random day offset within the last 7 days, random time within that day
    const daysAgo = Math.floor(Math.random() * 7);
    const timeInDay = Math.floor(Math.random() * DAY_MS);
    const ts = now - daysAgo * DAY_MS - timeInDay;

    // Pick a random host and a random banner owner (not the same)
    const hostMember  = members[Math.floor(Math.random() * members.length)];
    const ownerMember = randomOther(hostMember.siteId);
    if (!ownerMember) continue;

    const ownerBanner = banners.find(b => b.siteId === ownerMember.siteId);
    if (!ownerBanner) continue;

    // Record impression event
    events.push({
      eventId:      uid(),
      bannerSiteId: ownerMember.siteId,
      hostSiteId:   hostMember.siteId,
      type:         'impression',
      ts,
    });

    // Corrected ledger: host earns, owner spends (if balance > 0)
    ledger = [...ledger, {
      entryId: uid(),
      siteId:  hostMember.siteId,
      type:    'earn',
      amount:  1,
      reason:  'banner_displayed',
      ts,
    }];
    balances[hostMember.siteId] = (balances[hostMember.siteId] ?? 0) + 1;

    if ((balances[ownerMember.siteId] ?? 0) > 0) {
      ledger = [...ledger, {
        entryId: uid(),
        siteId:  ownerMember.siteId,
        type:    'spend',
        amount:  1,
        reason:  'banner_shown_elsewhere',
        ts,
      }];
      balances[ownerMember.siteId]--;
    }
  }

  // Distribute ~12 clicks over the last 7 days
  const TOTAL_CLICKS = 12;
  for (let i = 0; i < TOTAL_CLICKS; i++) {
    const daysAgo   = Math.floor(Math.random() * 7);
    const timeInDay = Math.floor(Math.random() * DAY_MS);
    const ts = now - daysAgo * DAY_MS - timeInDay;

    const hostMember  = members[Math.floor(Math.random() * members.length)];
    const ownerMember = randomOther(hostMember.siteId);
    if (!ownerMember) continue;

    const ownerBanner = banners.find(b => b.siteId === ownerMember.siteId);
    if (!ownerBanner) continue;

    events.push({
      eventId:      uid(),
      bannerSiteId: ownerMember.siteId,
      hostSiteId:   hostMember.siteId,
      type:         'click',
      ts,
    });
  }

  // Sort events chronologically so the feed looks natural
  events.sort((a, b) => a.ts - b.ts);

  writeKey(KEYS.members,       members);
  writeKey(KEYS.banners,       banners);
  writeKey(KEYS.ledger,        ledger);
  writeKey(KEYS.events,        events);
  writeKey(KEYS.schemaVersion, SCHEMA_VERSION);
}
