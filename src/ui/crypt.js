// Ghost Banner Exchange — Crypt directory component

import { readKey, writeKey } from '../lib/storage.js';
import { KEYS }              from '../lib/constants.js';
import { getBalance }        from '../core/ledger.js';
import { appendEvent }       from '../core/events.js';

/**
 * Renders the Crypt directory into `section`.
 * Re-renders on gbe:stateChanged.
 *
 * @param {HTMLElement} section
 */
export function initCrypt(section) {
  let searchQuery = '';

  function render() {
    const members  = readKey(KEYS.members, []);
    const banners  = readKey(KEYS.banners, []);
    const ledger   = readKey(KEYS.ledger,  []);
    const identity = readKey(KEYS.identity, null);

    // Sort newest first, active only
    const sorted = [...members]
      .filter(m => m.active)
      .sort((a, b) => b.registeredAt - a.registeredAt);

    const filtered = searchQuery
      ? sorted.filter(m => m.siteName.toLowerCase().includes(searchQuery.toLowerCase()))
      : sorted;

    section.innerHTML = `
      <h2 class="section-heading glow-text-orange" id="crypt-heading">⚰ The Crypt Directory</h2>
      <p style="font-size:17px;color:var(--gbe-gray);margin-bottom:1rem;">
        ${sorted.length} ${sorted.length === 1 ? 'soul' : 'souls'} haunting the network.
      </p>

      <div class="crypt-search">
        <label class="gbe-label" for="crypt-search-input">🔍 Search by name</label>
        <input class="gbe-input" type="search" id="crypt-search-input"
               placeholder="e.g. Haunted Gazette"
               value="${escHtml(searchQuery)}"
               aria-label="Search members by site name"/>
      </div>

      ${filtered.length === 0 ? `
        <div class="empty-state">
          <img src="assets/img/tombstone.svg" alt="Tombstone"/>
          <p class="pixel-text" style="font-size:0.5rem;">
            ${searchQuery ? 'No souls match your search.' : 'No members yet.'}
          </p>
        </div>
      ` : `
        <div class="crypt-grid" role="list">
          ${filtered.map(member => {
            const memberBanner = banners.find(b => b.siteId === member.siteId);
            const balance = Math.max(0, getBalance(ledger, member.siteId));
            const hostId  = identity?.siteId ?? 'crypt-visitor';

            return `
              <article class="crypt-card" role="listitem">
                ${memberBanner ? `
                  <a href="${escAttr(member.siteUrl)}"
                     target="_blank"
                     rel="noopener noreferrer"
                     class="crypt-banner-link"
                     data-banner-site="${escAttr(member.siteId)}"
                     data-host-site="${escAttr(hostId)}"
                     aria-label="Visit ${escHtml(member.siteName)} — click records a network click">
                    <img class="crypt-card-banner banner-glow"
                         src="${escAttr(memberBanner.imageData)}"
                         alt="Banner for ${escHtml(member.siteName)}"
                         width="234" height="30"
                         loading="lazy"/>
                  </a>
                ` : `
                  <div class="crypt-card-banner-placeholder"
                       role="img"
                       aria-label="No banner uploaded">
                    <img src="assets/img/tombstone.svg" alt="" aria-hidden="true" width="20" height="30"/>
                    <span style="font-size:12px;">No banner</span>
                  </div>
                `}
                <div class="crypt-card-name">${escHtml(member.siteName)}</div>
                <div class="crypt-card-balance" aria-label="${balance} credits">
                  💀 ${balance} credits
                </div>
                <a class="crypt-card-visit"
                   href="${escAttr(member.siteUrl)}"
                   target="_blank" rel="noopener noreferrer"
                   aria-label="Visit ${escHtml(member.siteName)} (opens in new tab)">
                  🌐 Visit site
                </a>
                ${member.seed ? '<span class="seed-badge" title="Demo member">👻 Demo</span>' : ''}
              </article>
            `;
          }).join('')}
        </div>
      `}
    `;

    // Re-attach search handler
    const searchInput = section.querySelector('#crypt-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        render();
      });
      // Restore focus if user was typing
      if (searchQuery) {
        searchInput.focus();
        // Move cursor to end
        const len = searchInput.value.length;
        searchInput.setSelectionRange(len, len);
      }
    }

    // Click tracking on banner links
    section.querySelectorAll('.crypt-banner-link').forEach(link => {
      link.addEventListener('click', () => {
        const bannerSiteId = link.dataset.bannerSite;
        const hostSiteId   = link.dataset.hostSite;
        if (bannerSiteId) {
          let evts = readKey(KEYS.events, []);
          evts = appendEvent(evts, { bannerSiteId, hostSiteId, type: 'click' });
          writeKey(KEYS.events, evts);
          window.dispatchEvent(new CustomEvent('gbe:stateChanged'));
        }
      });
    });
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
  const s = String(str);
  // Allow data: URLs (banner imageData)
  if (s.startsWith('data:')) return escHtml(s);
  // Allow absolute http(s) URLs
  if (s.startsWith('http://') || s.startsWith('https://')) return escHtml(s);
  return '#';
}
