// Ghost Banner Exchange — rotation widget
// Used by widget.html (and embed.html for previewing).
// Self-contained: reads state, selects banner, records impression, renders result.

import { readKey, writeKey } from '../lib/storage.js';
import { KEYS }              from '../lib/constants.js';
import { selectBanner }      from '../core/rotation.js';
import { appendEvent }       from '../core/events.js';

const PLACEHOLDER_SVG = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='468' height='60'>
  <rect width='468' height='60' fill='%230d0010'/>
  <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle'
        font-family='monospace' font-size='14' fill='%2339ff14'>
    👻 Ghost Banner Exchange — coming soon
  </text>
  <rect x='0' y='0' width='468' height='60' fill='none' stroke='%2339ff14' stroke-width='1'/>
</svg>`;

/**
 * Mounts the rotation widget into `container`.
 * Reads host siteId from `hostSiteId` parameter (URL query param or explicit arg).
 *
 * @param {HTMLElement} container
 * @param {string}      hostSiteId — the site displaying this widget
 */
export function mountWidget(container, hostSiteId) {
  if (!hostSiteId) {
    renderPlaceholder(container, 'No host siteId — add ?host=YOUR_SITE_ID to the URL');
    return;
  }

  const members = readKey(KEYS.members, []);
  const banners = readKey(KEYS.banners, []);
  const ledger  = readKey(KEYS.ledger,  []);

  const { banner, updatedLedger } = selectBanner(members, banners, ledger, hostSiteId);

  if (!banner) {
    renderPlaceholder(container, '');
    return;
  }

  // Persist updated ledger
  writeKey(KEYS.ledger, updatedLedger);

  // Record impression event
  let events = readKey(KEYS.events, []);
  events = appendEvent(events, {
    bannerSiteId: banner.siteId,
    hostSiteId,
    type: 'impression',
  });
  writeKey(KEYS.events, events);

  // Find the advertiser's site URL
  const advertiser = members.find(m => m.siteId === banner.siteId);
  const targetUrl  = advertiser?.siteUrl ?? '#';

  // Render
  container.setAttribute('role', 'region');
  container.setAttribute('aria-label', 'Ghost Banner Exchange widget');

  const link = document.createElement('a');
  link.href   = targetUrl;
  link.target = '_blank';
  link.rel    = 'noopener noreferrer';
  link.setAttribute('aria-label', `Visit ${advertiser?.siteName ?? 'advertiser'} — banner link`);
  link.style.display = 'block';

  const img = document.createElement('img');
  img.src    = banner.imageData;
  img.width  = 468;
  img.height = 60;
  img.alt    = `Banner: ${advertiser?.siteName ?? 'Ghost Banner Exchange member'}`;
  img.style.cssText = 'display:block;max-width:100%;height:auto;';

  link.addEventListener('click', (e) => {
    // Record click event (don't prevent navigation)
    let evts = readKey(KEYS.events, []);
    evts = appendEvent(evts, {
      bannerSiteId: banner.siteId,
      hostSiteId,
      type: 'click',
    });
    writeKey(KEYS.events, evts);
  });

  link.appendChild(img);
  container.innerHTML = '';
  container.appendChild(link);
}

function renderPlaceholder(container, msg) {
  container.setAttribute('role', 'region');
  container.setAttribute('aria-label', 'Ghost Banner Exchange widget — no banners available');

  const img = document.createElement('img');
  img.src    = PLACEHOLDER_SVG;
  img.width  = 468;
  img.height = 60;
  img.alt    = msg || 'Ghost Banner Exchange — coming soon';
  img.style.cssText = 'display:block;max-width:100%;height:auto;';

  container.innerHTML = '';
  container.appendChild(img);
}
