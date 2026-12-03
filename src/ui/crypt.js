// Ghost Banner Exchange — Crypt directory component

import { readKey }    from '../lib/storage.js';
import { KEYS }       from '../lib/constants.js';
import { getBalance } from '../core/ledger.js';

/**
 * Renders the Crypt directory into `section`.
 * Re-renders on gbe:stateChanged.
 *
 * @param {HTMLElement} section
 */
export function initCrypt(section) {
  function render() {
    const members = readKey(KEYS.members, []);
    const banners = readKey(KEYS.banners, []);
    const ledger  = readKey(KEYS.ledger,  []);

    // Sort newest first
    const sorted = [...members]
      .filter(m => m.active)
      .sort((a, b) => b.registeredAt - a.registeredAt);

    section.innerHTML = `
      <h2 class="section-heading glow-text-orange">⚰ The Crypt Directory</h2>
      <p style="font-size:17px;color:var(--gbe-gray);margin-bottom:1rem;">
        ${sorted.length} ${sorted.length === 1 ? 'soul' : 'souls'} haunting the network.
      </p>
      ${sorted.length === 0 ? `
        <div class="empty-state">
          <img src="assets/img/tombstone.svg" alt="Tombstone"/>
          <p class="pixel-text" style="font-size:0.5rem;">No members yet.</p>
        </div>
      ` : `
        <div class="crypt-grid" role="list">
          ${sorted.map(member => {
            const memberBanner = banners.find(b => b.siteId === member.siteId);
            const balance = Math.max(0, getBalance(ledger, member.siteId));

            return `
              <article class="crypt-card" role="listitem">
                ${memberBanner ? `
                  <img class="crypt-card-banner banner-glow"
                       src="${memberBanner.imageData}"
                       alt="Banner for ${escHtml(member.siteName)}"
                       width="234" height="30"
                       loading="lazy"/>
                ` : `
                  <div class="crypt-card-banner-placeholder"
                       role="img"
                       aria-label="No banner uploaded">
                    <img src="assets/img/tombstone.svg" alt="" aria-hidden="true" width="20" height="30"/>
                    <span style="font-size:12px;">No banner</span>
                  </div>
                `}
                <div class="crypt-card-name">${escHtml(member.siteName)}</div>
                <a class="crypt-card-url"
                   href="${escAttr(member.siteUrl)}"
                   target="_blank" rel="noopener noreferrer"
                   aria-label="Visit ${escHtml(member.siteName)} (opens in new tab)">
                  ${escHtml(member.siteUrl)}
                </a>
                <div class="crypt-card-balance" aria-label="${balance} credits">
                  💀 ${balance} credits
                </div>
                ${member.seed ? '<span class="seed-badge" title="Demo member">👻 Demo</span>' : ''}
              </article>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  render();
  window.addEventListener('gbe:stateChanged', render);
  window.addEventListener('gbe:bannerSaved',  render);
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escAttr(str) {
  // Only allow http/https URLs for safety
  const s = String(str);
  if (!s.startsWith('http://') && !s.startsWith('https://')) return '#';
  return escHtml(s);
}
