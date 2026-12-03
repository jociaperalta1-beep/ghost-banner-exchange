// Ghost Banner Exchange — in-browser canvas banner generator

import { uid }              from '../lib/uid.js';
import { readKey, writeKey } from '../lib/storage.js';
import { KEYS, BANNER_WIDTH, BANNER_HEIGHT } from '../lib/constants.js';
import { showToast }        from './toast.js';

const TEMPLATES = [
  { id: 'tombstone',    label: '⚰ Tombstone' },
  { id: 'hauntedhouse', label: '🏚 Haunted House' },
  { id: 'ghost',        label: '👻 Ghost' },
  { id: 'jackolantern', label: '🎃 Jack-o\'-Lantern' },
];

/** Draws the selected template onto ctx (468×60) */
function drawTemplate(ctx, templateId, siteName, tagline, palette) {
  const W = BANNER_WIDTH, H = BANNER_HEIGHT;
  const { bg, accent, textColor } = palette;

  // Clear
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Scanline overlay
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < H; y += 2) ctx.fillRect(0, y, W, 1);

  const iconSize = H - 8;
  const iconX = 4, iconY = 4;

  switch (templateId) {
    case 'tombstone': {
      // Tombstone silhouette
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(iconX, iconY + 2, iconSize * 0.75, iconSize * 0.9, [iconSize * 0.4, iconSize * 0.4, 2, 2]);
      ctx.fill();
      ctx.fillStyle = bg;
      ctx.font = '7px monospace';
      ctx.fillText('R.I.P', iconX + 3, iconY + iconSize * 0.55);
      break;
    }
    case 'hauntedhouse': {
      // House body
      ctx.fillStyle = accent;
      ctx.fillRect(iconX + iconSize * 0.1, iconY + iconSize * 0.4, iconSize * 0.8, iconSize * 0.6);
      // Roof triangle
      ctx.beginPath();
      ctx.moveTo(iconX,                  iconY + iconSize * 0.4);
      ctx.lineTo(iconX + iconSize / 2,   iconY);
      ctx.lineTo(iconX + iconSize,       iconY + iconSize * 0.4);
      ctx.closePath();
      ctx.fill();
      // Door
      ctx.fillStyle = bg;
      ctx.fillRect(iconX + iconSize * 0.38, iconY + iconSize * 0.65, iconSize * 0.24, iconSize * 0.35);
      // Lit windows
      ctx.fillStyle = '#ffff00';
      ctx.fillRect(iconX + iconSize * 0.12, iconY + iconSize * 0.48, iconSize * 0.2, iconSize * 0.18);
      ctx.fillRect(iconX + iconSize * 0.65, iconY + iconSize * 0.48, iconSize * 0.2, iconSize * 0.18);
      break;
    }
    case 'ghost': {
      // Ghost body
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(iconX + iconSize / 2, iconY + iconSize / 2, iconSize / 2, Math.PI, 0);
      ctx.lineTo(iconX + iconSize, iconY + iconSize);
      ctx.lineTo(iconX + iconSize * 0.75, iconY + iconSize * 0.82);
      ctx.lineTo(iconX + iconSize * 0.5,  iconY + iconSize);
      ctx.lineTo(iconX + iconSize * 0.25, iconY + iconSize * 0.82);
      ctx.lineTo(iconX,                   iconY + iconSize);
      ctx.closePath();
      ctx.fill();
      // Eyes
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(iconX + iconSize * 0.33, iconY + iconSize * 0.47, iconSize * 0.09, iconSize * 0.11, 0, 0, Math.PI * 2);
      ctx.ellipse(iconX + iconSize * 0.67, iconY + iconSize * 0.47, iconSize * 0.09, iconSize * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'jackolantern': {
      const cx = iconX + iconSize / 2;
      const cy = iconY + iconSize / 2 + 2;
      const r  = iconSize / 2 - 2;
      // Pumpkin body
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      // Stem
      ctx.fillStyle = '#228B22';
      ctx.fillRect(cx - 2, iconY, 4, 6);
      // Face — triangle eyes
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.5, cy - r * 0.1);
      ctx.lineTo(cx - r * 0.2, cy - r * 0.4);
      ctx.lineTo(cx - r * 0.1, cy - r * 0.1);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.1, cy - r * 0.1);
      ctx.lineTo(cx + r * 0.3, cy - r * 0.4);
      ctx.lineTo(cx + r * 0.5, cy - r * 0.1);
      ctx.fill();
      // Jagged mouth
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.45, cy + r * 0.25);
      ctx.lineTo(cx - r * 0.3,  cy + r * 0.1);
      ctx.lineTo(cx - r * 0.1,  cy + r * 0.3);
      ctx.lineTo(cx,             cy + r * 0.1);
      ctx.lineTo(cx + r * 0.1,  cy + r * 0.3);
      ctx.lineTo(cx + r * 0.3,  cy + r * 0.1);
      ctx.lineTo(cx + r * 0.45, cy + r * 0.25);
      ctx.fill();
      break;
    }
  }

  // Border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, W - 1, H - 1);

  // Site name text
  const textX = iconSize + 14;
  ctx.fillStyle = accent;
  ctx.font = 'bold 11px monospace';
  ctx.textBaseline = 'middle';
  const name = siteName.length > 32 ? siteName.slice(0, 30) + '…' : siteName;
  ctx.fillText(name, textX, H * 0.38);

  // Tagline
  ctx.fillStyle = textColor;
  ctx.font = '9px monospace';
  const tag = tagline.length > 44 ? tagline.slice(0, 42) + '…' : tagline;
  ctx.fillText(tag, textX, H * 0.72);
}

const PALETTES = [
  { id: 'green',  label: 'Toxic Green',    bg: '#040c04', accent: '#39ff14', textColor: '#ccffcc' },
  { id: 'orange', label: 'Pumpkin Orange', bg: '#1f0f00', accent: '#ff7a00', textColor: '#ffe0b2' },
  { id: 'purple', label: 'Cursed Purple',  bg: '#10001f', accent: '#cc00ff', textColor: '#f0ccff' },
  { id: 'red',    label: 'Blood Red',      bg: '#0a0000', accent: '#cc0000', textColor: '#ffcccc' },
];

/**
 * Renders the banner generator UI into `container`.
 *
 * @param {HTMLElement} container
 * @param {string}      siteId
 * @param {string}      siteName   — pre-fills the site name text field
 */
export function initBannerGenerator(container, siteId, siteName = '') {
  container.innerHTML = `
    <div class="gbe-card">
      <h3 class="pixel-text" style="font-size:0.5rem;color:var(--gbe-orange);margin-bottom:0.75rem;">
        🎨 Generate a Banner
      </h3>

      <div class="gbe-field mb-1">
        <label class="gbe-label">Template</label>
        <div class="template-grid" id="gen-template-grid" role="radiogroup" aria-label="Banner template">
          ${TEMPLATES.map((t, i) => `
            <button type="button" class="template-btn${i === 0 ? ' active' : ''}"
                    data-template="${t.id}"
                    role="radio" aria-checked="${i === 0 ? 'true' : 'false'}"
                    aria-label="${t.label} template">
              ${t.label}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="gbe-field mb-1">
        <label class="gbe-label">Colour</label>
        <div class="template-grid" id="gen-palette-grid" role="radiogroup" aria-label="Colour palette">
          ${PALETTES.map((p, i) => `
            <button type="button" class="template-btn${i === 0 ? ' active' : ''}"
                    data-palette="${p.id}"
                    role="radio" aria-checked="${i === 0 ? 'true' : 'false'}"
                    aria-label="${p.label} colour">
              ${p.label}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="gbe-field">
        <label class="gbe-label" for="gen-site-name">Site Name</label>
        <input class="gbe-input" type="text" id="gen-site-name" maxlength="40"
               value="${siteName.replace(/"/g, '&quot;')}" placeholder="Your Site Name"/>
      </div>

      <div class="gbe-field">
        <label class="gbe-label" for="gen-tagline">Tagline</label>
        <input class="gbe-input" type="text" id="gen-tagline" maxlength="50"
               placeholder="Enter the darkness…"/>
      </div>

      <div class="mt-1 mb-1">
        <p style="font-size:14px;color:var(--gbe-gray);margin-bottom:0.3rem;">Preview:</p>
        <div class="banner-glow" style="display:inline-block;max-width:100%;">
          <canvas id="gen-canvas" width="468" height="60"
                  aria-label="Banner preview: ${siteName || 'Your site'} — tombstone template"
                  role="img"
                  style="max-width:100%;height:auto;display:block;border:1px solid var(--gbe-border);"></canvas>
        </div>
      </div>

      <div id="gen-error" class="gbe-error" aria-live="assertive"></div>

      <button class="gbe-btn gbe-btn-primary mt-1" id="gen-use-btn">
        ✅ Use this Banner
      </button>
    </div>
  `;

  const canvas      = container.querySelector('#gen-canvas');
  const ctx         = canvas.getContext('2d');
  const nameInput   = container.querySelector('#gen-site-name');
  const tagInput    = container.querySelector('#gen-tagline');
  const templateGrid = container.querySelector('#gen-template-grid');
  const paletteGrid  = container.querySelector('#gen-palette-grid');
  const useBtn      = container.querySelector('#gen-use-btn');
  const errEl       = container.querySelector('#gen-error');

  let activeTemplate = TEMPLATES[0].id;
  let activePalette  = PALETTES[0];

  function redraw() {
    const name = nameInput.value || 'Your Site';
    const tag  = tagInput.value  || 'Visit us!';
    drawTemplate(ctx, activeTemplate, name, tag, activePalette);

    // Update ARIA label
    canvas.setAttribute('aria-label',
      `Banner preview: ${name} — ${activeTemplate} template, ${activePalette.label} colour`);
  }

  // Template buttons
  templateGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-template]');
    if (!btn) return;
    activeTemplate = btn.dataset.template;
    templateGrid.querySelectorAll('.template-btn').forEach(b => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-checked', b === btn ? 'true' : 'false');
    });
    redraw();
  });

  // Palette buttons
  paletteGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-palette]');
    if (!btn) return;
    activePalette = PALETTES.find(p => p.id === btn.dataset.palette) || PALETTES[0];
    paletteGrid.querySelectorAll('.template-btn').forEach(b => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-checked', b === btn ? 'true' : 'false');
    });
    redraw();
  });

  nameInput.addEventListener('input', redraw);
  tagInput.addEventListener('input',  redraw);

  // Initial draw
  redraw();

  // "Use this banner" button
  useBtn.addEventListener('click', () => {
    errEl.textContent = '';
    let dataUrl;
    try {
      dataUrl = canvas.toDataURL('image/png');
    } catch (err) {
      errEl.textContent = `Could not export banner: ${err.message}. This may be a browser security restriction.`;
      showToast('Banner export failed — see error message below the generator.', 'error');
      return;
    }

    const bannerId = uid();
    const banner   = {
      bannerId,
      siteId,
      imageData: dataUrl,
      width:     BANNER_WIDTH,
      height:    BANNER_HEIGHT,
      createdAt: Date.now(),
    };

    const banners = readKey(KEYS.banners, []);
    banners.push(banner);
    writeKey(KEYS.banners, banners);

    const members   = readKey(KEYS.members, []);
    const memberIdx = members.findIndex(m => m.siteId === siteId);
    if (memberIdx !== -1) {
      members[memberIdx].bannerIds.push(bannerId);
      writeKey(KEYS.members, members);
    }

    showToast('✅ Banner saved from generator!', 'info');
    window.dispatchEvent(new CustomEvent('gbe:bannerSaved', { detail: { bannerId, siteId } }));
  });
}
