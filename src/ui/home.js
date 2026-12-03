// Ghost Banner Exchange — Home / Landing section

import { readKey, writeKey } from '../lib/storage.js';
import { KEYS }              from '../lib/constants.js';
import { appendEvent }       from '../core/events.js';

/**
 * Initialises the #home landing section.
 * @param {HTMLElement} section
 */
export function initHome(section) {
  render(section);

  // Refresh network stats when state changes
  window.addEventListener('gbe:stateChanged', () => render(section));
  window.addEventListener('gbe:bannerSaved',  () => render(section));
}

function render(section) {
  const members  = readKey(KEYS.members, []);
  const banners  = readKey(KEYS.banners, []);
  const events   = readKey(KEYS.events,  []);
  const identity = readKey(KEYS.identity, null);

  const totalMembers     = members.filter(m => m.active).length;
  const totalBanners     = banners.length;
  const totalImpressions = events.filter(e => e.type === 'impression').length;
  const totalClicks      = events.filter(e => e.type === 'click').length;

  // Pick up to 4 "recently risen" banners (newest members first)
  const recentBanners = [...members]
    .filter(m => m.active)
    .sort((a, b) => b.registeredAt - a.registeredAt)
    .slice(0, 4)
    .map(m => ({
      member: m,
      banner: banners.find(b => b.siteId === m.siteId),
    }))
    .filter(x => x.banner);

  // CTA target depends on registration status
  const ctaHref = identity ? '#dashboard' : '#register';
  const ctaLabel = identity ? '📊 Go to Your Dashboard' : '⚰ Raise Your Site from the Dead';

  // Determine host ID for the iframe widget
  const hostId = identity?.siteId ?? members[0]?.siteId ?? '';
  const widgetSrc = hostId
    ? `widget.html?host=${encodeURIComponent(hostId)}`
    : 'widget.html';

  section.innerHTML = `
    <div class="home-hero">
      <h1 class="home-hero-title glow-text-orange" id="home-heading">
        GHOST BANNER EXCHANGE
      </h1>
      <p class="home-hero-subtitle glow-text-green">
        The 1990s banner exchange, raised from the dead.
      </p>
      <p class="home-story">
        In 1996, LinkExchange let tiny independent sites trade 468&times;60 banners on a simple
        1&#58;1 credit system — you show my banner, I show yours. It grew to millions of members
        before Microsoft bought it and shut it down in 2001.
        Ghost Banner Exchange resurrects that idea exactly as it was, except it runs entirely in
        your browser with zero servers, zero tracking, and zero dollars.
      </p>
    </div>

    <!-- Live rotating banner from the network -->
    <div class="home-banner-frame">
      <iframe
        src="${escAttr(widgetSrc)}"
        width="468"
        height="60"
        style="border:none;display:block;max-width:100%;"
        title="Ghost Banner Exchange — live network banner"
        loading="lazy"
        id="home-widget-iframe"
      ></iframe>
      <p class="home-banner-caption">↑ Live banner from the network — rotates every 4 seconds</p>
    </div>

    <!-- Live network stats -->
    <div class="home-network-stats" aria-label="Network statistics">
      <div class="stat-card">
        <span class="stat-value glow-text-green" id="stat-members">${totalMembers}</span>
        <span class="stat-label">Members</span>
      </div>
      <div class="stat-card">
        <span class="stat-value" id="stat-banners">${totalBanners}</span>
        <span class="stat-label">Banners</span>
      </div>
      <div class="stat-card">
        <span class="stat-value" id="stat-impressions">${totalImpressions}</span>
        <span class="stat-label">Impressions</span>
      </div>
      <div class="stat-card">
        <span class="stat-value" id="stat-clicks">${totalClicks}</span>
        <span class="stat-label">Clicks</span>
      </div>
    </div>

    <!-- How it works -->
    <h2 class="section-heading glow-text-orange" style="margin-top:1.5rem;">How It Works</h2>
    <div class="home-how-it-works" role="list" aria-label="How the exchange works">
      <div class="how-step" role="listitem">
        <div class="how-step-title">Register Your Site</div>
        <p class="how-step-desc">
          Add your site name and URL. You get 10 starter credits to kick things off.
        </p>
      </div>
      <div class="how-step" role="listitem">
        <div class="how-step-title">Make a 468&times;60 Banner</div>
        <p class="how-step-desc">
          Upload a PNG/GIF/JPEG or use the in-browser spooky banner generator — no design tool needed.
        </p>
      </div>
      <div class="how-step" role="listitem">
        <div class="how-step-title">Paste the Snippet &amp; Earn</div>
        <p class="how-step-desc">
          Drop one line of HTML on your site. Every banner you display earns 1 credit; every display of yours costs 1.
        </p>
      </div>
    </div>

    <!-- CTAs -->
    <div class="home-cta">
      <a href="${escAttr(ctaHref)}" class="gbe-btn gbe-btn-primary">${ctaLabel}</a>
      <a href="#crypt" class="gbe-btn gbe-btn-secondary">⚰ Enter the Crypt</a>
    </div>

    <!-- Recently risen -->
    ${recentBanners.length > 0 ? `
      <div class="home-recently-risen">
        <h2 class="section-heading glow-text-orange">Recently Risen</h2>
        <div class="recently-risen-strip" role="list" aria-label="Recently joined member banners">
          ${recentBanners.map(({ member, banner }) => `
            <a href="${escAttr(member.siteUrl)}"
               target="_blank"
               rel="noopener noreferrer"
               role="listitem"
               aria-label="Visit ${escHtml(member.siteName)}"
               data-banner-id="${escAttr(banner.bannerId)}"
               data-banner-site="${escAttr(banner.siteId)}"
               data-host-site="${escAttr(identity?.siteId ?? '')}"
               class="recently-risen-link">
              <img src="${escAttr(banner.imageData)}"
                   class="recently-risen-banner banner-glow"
                   width="234" height="30"
                   alt="Banner for ${escHtml(member.siteName)}"
                   loading="lazy"/>
            </a>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;

  // Wire click tracking for recently risen banners
  section.querySelectorAll('.recently-risen-link').forEach(link => {
    link.addEventListener('click', () => {
      const bannerSiteId = link.dataset.bannerSite;
      const hostSiteId   = link.dataset.hostSite || (identity?.siteId ?? 'home-visitor');
      if (bannerSiteId) {
        let evts = readKey(KEYS.events, []);
        evts = appendEvent(evts, { bannerSiteId, hostSiteId, type: 'click' });
        writeKey(KEYS.events, evts);
      }
    });
  });

  // Set up 4-second iframe refresh (home section only, not ?rotate=0 widget)
  startHomeRotation(section, hostId);
}

let _homeRotationTimer = null;

function startHomeRotation(section, hostId) {
  if (_homeRotationTimer) {
    clearInterval(_homeRotationTimer);
    _homeRotationTimer = null;
  }
  if (!hostId) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return; // respect motion preference

  _homeRotationTimer = setInterval(() => {
    const iframe = section.querySelector('#home-widget-iframe');
    if (!iframe || !document.contains(iframe)) {
      clearInterval(_homeRotationTimer);
      _homeRotationTimer = null;
      return;
    }
    // Reload the iframe src to trigger a fresh banner selection
    const src = iframe.src;
    iframe.src = '';
    requestAnimationFrame(() => { iframe.src = src; });
  }, 4000);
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
  // Allow fragment hrefs and relative widget URLs
  if (s.startsWith('#') || s.startsWith('widget')) return escHtml(s);
  // Allow data: URLs (banner imageData stored as data-URL)
  if (s.startsWith('data:')) return escHtml(s);
  // Allow absolute http(s) URLs
  if (s.startsWith('http://') || s.startsWith('https://')) return escHtml(s);
  // Block anything else (javascript:, etc.)
  return '#';
}
