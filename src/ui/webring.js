// Ghost Banner Exchange — Webring navigation component

import { readKey, writeKey } from '../lib/storage.js';
import { KEYS }              from '../lib/constants.js';
import { appendEvent }       from '../core/events.js';

/**
 * Renders the Webring section into `section`.
 *
 * @param {HTMLElement} section
 */
export function initWebring(section) {
  function render() {
    const members = readKey(KEYS.members, []).filter(m => m.active);
    const banners = readKey(KEYS.banners, []);
    const count   = members.length;
    const cursor  = readKey(KEYS.webringSeed, 0);
    const pos     = count > 0 ? (((cursor % count) + count) % count) : 0;

    const alone   = count <= 1;
    const current = members[pos] ?? null;

    // Find the most recent banner for the current member
    const currentBanner = current
      ? banners.filter(b => b.siteId === current.siteId).at(-1) ?? null
      : null;

    section.innerHTML = `
      <h2 class="section-heading glow-text-orange">🕸 The Haunted Webring</h2>

      <div class="webring-box retro-border-orange">
        <div class="webring-title glow-text-orange">⟵ Traverse the Ring ⟶</div>

        ${alone ? `
          <p class="pixel-text" style="font-size:0.45rem;color:var(--gbe-muted);margin:1rem 0;">
            👻 You are the only ghost in the ring.
          </p>
        ` : `
          <p class="webring-position" aria-live="polite" id="webring-position">
            Site ${pos + 1} of ${count}
            ${current ? `— <strong style="color:var(--gbe-green)">${escHtml(current.siteName)}</strong>` : ''}
          </p>

          ${currentBanner ? `
            <div style="margin:1rem 0;text-align:center;">
              <a href="${escAttr(current.siteUrl)}" target="_blank" rel="noopener noreferrer"
                 id="webring-banner-link"
                 aria-label="Visit ${escHtml(current.siteName)} (opens in new tab)">
                <img src="${currentBanner.imageData}"
                     width="468" height="60"
                     alt="${escHtml(current.siteName)} banner"
                     class="banner-glow"
                     style="max-width:100%;height:auto;border:1px solid var(--gbe-border);cursor:pointer;"
                     id="webring-banner-img"
                     loading="lazy"/>
              </a>
            </div>
          ` : `
            <div style="margin:1rem 0;text-align:center;">
              <p style="font-size:14px;color:var(--gbe-muted);">👻 No banner yet</p>
            </div>
          `}
        `}

        <div class="webring-controls">
          <button class="gbe-btn gbe-btn-secondary" id="webring-prev-btn"
                  ${alone ? 'disabled' : ''}
                  aria-label="Previous haunted site">
            ◀ Previous
          </button>
          <button class="gbe-btn gbe-btn-secondary" id="webring-next-btn"
                  ${alone ? 'disabled' : ''}
                  aria-label="Next haunted site">
            Next ▶
          </button>
        </div>

        ${current && !alone ? `
          <p style="margin-top:1rem;font-size:16px;color:var(--gbe-gray);">
            <a href="${escAttr(current.siteUrl)}" target="_blank" rel="noopener noreferrer"
               style="color:var(--gbe-orange);"
               aria-label="Visit ${escHtml(current.siteName)} (opens in new tab)">
              ${escHtml(current.siteUrl)}
            </a>
          </p>
        ` : ''}
      </div>
    `;

    const prevBtn    = section.querySelector('#webring-prev-btn');
    const nextBtn    = section.querySelector('#webring-next-btn');
    const bannerLink = section.querySelector('#webring-banner-link');

    prevBtn?.addEventListener('click', () => navigate(-1));
    nextBtn?.addEventListener('click', () => navigate(1));

    if (bannerLink && currentBanner) {
      bannerLink.addEventListener('click', () => {
        // Record a click event for this banner
        let events = readKey(KEYS.events, []);
        const identity = readKey(KEYS.identity, null);
        const hostSiteId = identity?.siteId ?? 'webring';
        events = appendEvent(events, {
          bannerSiteId: currentBanner.siteId,
          hostSiteId,
          type: 'click',
        });
        writeKey(KEYS.events, events);
        window.dispatchEvent(new CustomEvent('gbe:stateChanged'));
      });
    }
  }

  function navigate(direction) {
    const members = readKey(KEYS.members, []).filter(m => m.active);
    const count   = members.length;
    if (count <= 1) return;

    let cursor = readKey(KEYS.webringSeed, 0);
    cursor     = (((cursor + direction) % count) + count) % count;
    writeKey(KEYS.webringSeed, cursor);

    const target = members[cursor];
    if (target) {
      window.open(target.siteUrl, '_blank', 'noopener,noreferrer');
    }

    render();
  }

  render();
  window.addEventListener('gbe:stateChanged', render);
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escAttr(str) {
  const s = String(str);
  if (!s.startsWith('http://') && !s.startsWith('https://')) return '#';
  return escHtml(s);
}
