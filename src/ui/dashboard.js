// Ghost Banner Exchange — stats dashboard component

import { readKey, writeKey } from '../lib/storage.js';
import { KEYS }              from '../lib/constants.js';
import { formatDate, startOfDay } from '../lib/date.js';
import { getBalance }        from '../core/ledger.js';
import { selectBanner }      from '../core/rotation.js';
import { appendEvent }       from '../core/events.js';
import { showToast }         from './toast.js';
import { initBannerUpload }    from './banner-upload.js';
import { initBannerGenerator } from './banner-generator.js';
import { initSnippet }         from './snippet.js';

/** Returns the last N calendar days as 'YYYY-MM-DD' strings, oldest first */
function lastNDays(n) {
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    days.push(formatDate(d.getTime()));
  }
  return days;
}

function drawChart(canvas, days, servedData, receivedData) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  ctx.clearRect(0, 0, W, H);

  const all    = [...servedData, ...receivedData];
  const maxVal = Math.max(1, ...all);
  const barW   = Math.floor((W - 60) / days.length / 2);
  const padL   = 50;
  const padB   = 30;
  const chartH = H - padB - 10;

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth   = 1;
  for (let i = 0; i <= 4; i++) {
    const y = 10 + ((chartH) / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - 10, y);
    ctx.stroke();
    // Y-axis label
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font      = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), padL - 4, y + 4);
  }

  // Bars for each day
  const slotW = (W - padL - 10) / days.length;
  days.forEach((day, i) => {
    const x = padL + i * slotW;

    // Served (green)
    const sv = servedData[i] ?? 0;
    const svH = Math.max(sv > 0 ? 2 : 0, (sv / maxVal) * chartH);
    ctx.fillStyle = 'rgba(57, 255, 20, 0.75)';
    ctx.fillRect(x + slotW * 0.05, 10 + chartH - svH, barW, svH);

    // Received (orange)
    const rc = receivedData[i] ?? 0;
    const rcH = Math.max(rc > 0 ? 2 : 0, (rc / maxVal) * chartH);
    ctx.fillStyle = 'rgba(255, 122, 0, 0.75)';
    ctx.fillRect(x + slotW * 0.05 + barW + 2, 10 + chartH - rcH, barW, rcH);

    // X-axis label (abbreviated date MM-DD)
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font      = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(day.slice(5), x + slotW / 2, H - 8);
  });

  // Legend
  ctx.font      = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(57,255,20,0.9)';
  ctx.fillRect(padL, H - 28, 10, 10);
  ctx.fillStyle = '#ccc';
  ctx.fillText('Served', padL + 14, H - 20);

  ctx.fillStyle = 'rgba(255,122,0,0.9)';
  ctx.fillRect(padL + 80, H - 28, 10, 10);
  ctx.fillStyle = '#ccc';
  ctx.fillText('Received', padL + 94, H - 20);
}

/**
 * Renders and re-renders the dashboard stats area.
 */
function renderStats(statsDiv, identity) {
  const events  = readKey(KEYS.events, []);
  const ledger  = readKey(KEYS.ledger, []);
  const members = readKey(KEYS.members, []);
  const { siteId } = identity;

  // Compute stats
  const served   = events.filter(e => e.hostSiteId   === siteId && e.type === 'impression').length;
  const received = events.filter(e => e.bannerSiteId === siteId && e.type === 'impression').length;
  const clicks   = events.filter(e => e.bannerSiteId === siteId && e.type === 'click').length;
  const ctr      = received > 0 ? ((clicks / received) * 100).toFixed(2) : '0.00';
  const balance  = Math.max(0, getBalance(ledger, siteId));

  // 7-day chart data — always render (zeros allowed)
  const days         = lastNDays(7);
  const servedData   = days.map(d => {
    const dayStart = startOfDay(new Date(d + 'T00:00:00Z').getTime());
    const dayEnd   = dayStart + 86_400_000;
    return events.filter(e =>
      e.hostSiteId === siteId && e.type === 'impression' &&
      e.ts >= dayStart && e.ts < dayEnd
    ).length;
  });
  const receivedData = days.map(d => {
    const dayStart = startOfDay(new Date(d + 'T00:00:00Z').getTime());
    const dayEnd   = dayStart + 86_400_000;
    return events.filter(e =>
      e.bannerSiteId === siteId && e.type === 'impression' &&
      e.ts >= dayStart && e.ts < dayEnd
    ).length;
  });

  // Last 10 ledger entries for this site (newest first)
  const myLedger = ledger
    .filter(e => e.siteId === siteId)
    .slice(-10)
    .reverse();

  // Network activity mini-feed — last 6 events (any type) touching any member
  const memberMap = Object.fromEntries(members.map(m => [m.siteId, m.siteName]));
  const lastEvents = [...events]
    .reverse()
    .filter(e => e.type === 'impression' || e.type === 'click')
    .slice(0, 6);

  statsDiv.innerHTML = `
    <h2 class="section-heading glow-text-orange" id="dashboard-heading">📊 Haunting Dashboard</h2>

    <p style="font-size:16px;color:var(--gbe-gray);margin-bottom:1rem;">
      Welcome back, <span style="color:var(--gbe-green)">${escHtml(identity.siteName)}</span>
    </p>

    <div class="stats-grid">
      <div class="stat-card">
        <span class="stat-value glow-text-green">${balance}</span>
        <span class="stat-label">Credits</span>
      </div>
      <div class="stat-card">
        <span class="stat-value">${served}</span>
        <span class="stat-label">Banners shown on your site</span>
      </div>
      <div class="stat-card">
        <span class="stat-value">${received}</span>
        <span class="stat-label">Your banner's impressions</span>
      </div>
      <div class="stat-card">
        <span class="stat-value">${clicks}</span>
        <span class="stat-label">Clicks</span>
      </div>
      <div class="stat-card">
        <span class="stat-value">${ctr}%</span>
        <span class="stat-label">CTR</span>
      </div>
    </div>

    <div class="ratio-explainer">
      <strong style="color:var(--gbe-green)">Ratio 1:1</strong> —
      Every banner you display on your site earns you 1 credit. Every time your banner is shown elsewhere, it costs 1 credit.
    </div>

    <div class="chart-container">
      <p class="pixel-text" style="font-size:0.45rem;color:var(--gbe-gray);margin-bottom:0.5rem;">
        7-Day Activity
      </p>
      <canvas id="dashboard-chart" width="680" height="160"
              aria-label="7-day impressions bar chart"
              role="img"
              style="width:100%;max-width:680px;height:auto;"></canvas>
    </div>

    <div class="gbe-card mt-1">
      <h3 class="pixel-text" style="font-size:0.45rem;color:var(--gbe-orange);margin-bottom:0.75rem;">
        🌐 Network Activity
      </h3>
      ${lastEvents.length === 0 ? `
        <p style="font-size:16px;color:var(--gbe-muted);">No network activity yet.</p>
      ` : `
        <ul style="list-style:none;font-size:15px;line-height:1.9;" aria-label="Recent network events">
          ${lastEvents.map(ev => {
            const bannerName = memberMap[ev.bannerSiteId] ?? ev.bannerSiteId;
            const hostName   = memberMap[ev.hostSiteId]   ?? ev.hostSiteId;
            const icon  = ev.type === 'click' ? '🖱' : '👁';
            const label = ev.type === 'click'
              ? `<span style="color:var(--gbe-orange)">${escHtml(bannerName)}</span> clicked on <span style="color:var(--gbe-green)">${escHtml(hostName)}</span>`
              : `<span style="color:var(--gbe-orange)">${escHtml(bannerName)}</span> shown on <span style="color:var(--gbe-green)">${escHtml(hostName)}</span>`;
            return `<li>${icon} ${label}</li>`;
          }).join('')}
        </ul>
      `}
    </div>

    <div class="gbe-card mt-1">
      <h3 class="pixel-text" style="font-size:0.45rem;color:var(--gbe-orange);margin-bottom:0.75rem;">
        👻 Haunt the Network (Simulation)
      </h3>
      <p class="demo-haunt-label" style="margin-bottom:0.5rem;">
        Simulate 25 banner impressions served on your site to see credits grow.
        <strong>This is a demo — no real impressions are created.</strong>
      </p>
      <div class="demo-haunt-btn">
        <button class="gbe-btn gbe-btn-ghost" id="haunt-demo-btn">
          👻 Simulate 25 Impressions
        </button>
        <span class="demo-haunt-label" aria-live="polite" id="haunt-demo-status"></span>
      </div>
    </div>

    <div class="gbe-card mt-1">
      <h3 class="pixel-text" style="font-size:0.45rem;color:var(--gbe-orange);margin-bottom:0.5rem;">
        📜 Last 10 Ledger Entries
      </h3>
      ${myLedger.length === 0 ? `
        <p style="font-size:16px;color:var(--gbe-muted);">No ledger entries yet.</p>
      ` : `
        <table class="ledger-table" aria-label="Recent ledger entries">
          <thead>
            <tr>
              <th scope="col">Type</th>
              <th scope="col">Amount</th>
              <th scope="col">Reason</th>
              <th scope="col">Date</th>
            </tr>
          </thead>
          <tbody>
            ${myLedger.map(e => {
              const reasonLabel = formatLedgerReason(e.type, e.reason);
              return `
              <tr>
                <td class="${e.type}">${e.type === 'earn' ? `▲ Earn +${e.amount}` : `▼ Spend -${e.amount}`}</td>
                <td>${e.amount}</td>
                <td>${escHtml(reasonLabel)}</td>
                <td>${formatDate(e.ts)}</td>
              </tr>
            `}).join('')}
          </tbody>
        </table>
      `}
    </div>
  `;

  // Always draw chart (zeros are fine)
  const canvas = statsDiv.querySelector('#dashboard-chart');
  drawChart(canvas, days, servedData, receivedData);

  // Demo haunt button
  const hauntBtn    = statsDiv.querySelector('#haunt-demo-btn');
  const hauntStatus = statsDiv.querySelector('#haunt-demo-status');
  if (hauntBtn) {
    hauntBtn.addEventListener('click', () => runDemoHaunt(siteId, hauntStatus));
  }
}

/**
 * Renders the "Your Banner" area below the stats.
 */
function renderBannerArea(bannerDiv, identity) {
  const banners = readKey(KEYS.banners, []);
  const mine    = banners.filter(b => b.siteId === identity.siteId);

  bannerDiv.innerHTML = '';

  const heading = document.createElement('h3');
  heading.className = 'pixel-text';
  heading.style.cssText = 'font-size:0.5rem;color:var(--gbe-green);margin:1.5rem 0 1rem;';
  heading.textContent = '🖼 Your Banner';
  bannerDiv.appendChild(heading);

  if (mine.length > 0) {
    const previewCard = document.createElement('div');
    previewCard.className = 'gbe-card';
    previewCard.innerHTML = `
      <p class="pixel-text" style="font-size:0.4rem;color:var(--gbe-gray);margin-bottom:0.75rem;">Current banner (468×60)</p>
      <img src="${mine[mine.length - 1].imageData}"
           width="468" height="60"
           alt="Your current banner"
           class="banner-glow"
           style="max-width:100%;height:auto;border:1px solid var(--gbe-border);"
           loading="lazy"/>
    `;
    bannerDiv.appendChild(previewCard);
  } else {
    const promptCard = document.createElement('div');
    promptCard.className = 'gbe-card';
    promptCard.innerHTML = `
      <p class="pixel-text" style="font-size:0.45rem;color:var(--gbe-orange);margin-bottom:0.75rem;">
        👻 You need a banner to participate!
      </p>
      <p style="font-size:16px;color:var(--gbe-gray);">Upload an image or generate one below.</p>
    `;
    bannerDiv.appendChild(promptCard);
  }

  // Always show banner tools
  const uploadDiv  = document.createElement('div');
  const genDiv     = document.createElement('div');
  const snippetDiv = document.createElement('div');
  bannerDiv.appendChild(uploadDiv);
  bannerDiv.appendChild(genDiv);
  bannerDiv.appendChild(snippetDiv);

  initBannerUpload(uploadDiv, identity.siteId);
  initBannerGenerator(genDiv, identity.siteId, identity.siteName);
  initSnippet(snippetDiv, identity.siteId);
}

/**
 * Initialises the dashboard section.
 * Sets up a stable two-div structure so stats re-render doesn't destroy the banner area.
 *
 * @param {HTMLElement} section
 * @param {{ siteId: string, siteName: string }} identity
 */
export function initDashboard(section, identity) {
  // Build a stable structure — stats area + banner setup area
  // We never replace the outer section's HTML after this point.
  const statsDiv  = document.createElement('div');
  statsDiv.id     = 'dashboard-stats';

  const bannerDiv = document.createElement('div');
  bannerDiv.id    = 'dashboard-banner-area';

  section.innerHTML = '';
  section.appendChild(statsDiv);
  section.appendChild(bannerDiv);

  function refreshStats() {
    renderStats(statsDiv, identity);
  }

  function refreshBanners() {
    renderBannerArea(bannerDiv, identity);
  }

  refreshStats();
  refreshBanners();

  window.addEventListener('gbe:stateChanged', refreshStats);
  window.addEventListener('gbe:bannerSaved',  () => {
    refreshStats();
    refreshBanners();
  });
}

/**
 * Simulates 25 impressions (spend from requester, earn for a random other member).
 */
function runDemoHaunt(siteId, statusEl) {
  const members = readKey(KEYS.members, []);
  const banners = readKey(KEYS.banners, []);
  let   ledger  = readKey(KEYS.ledger,  []);
  let   events  = readKey(KEYS.events,  []);

  let count = 0;
  for (let i = 0; i < 25; i++) {
    const result = selectBanner(members, banners, ledger, siteId);
    if (result.banner === null) break;

    ledger = result.updatedLedger;
    events = appendEvent(events, {
      bannerSiteId: result.banner.siteId,
      hostSiteId:   siteId,
      type:         'impression',
    });
    count++;
  }

  writeKey(KEYS.ledger, ledger);
  writeKey(KEYS.events, events);

  if (count === 0) {
    statusEl.textContent = 'No other members to rotate with yet.';
    showToast('No other members in the network — seed data may still be loading.', 'warn');
  } else {
    statusEl.textContent = `Simulated ${count} impressions.`;
    showToast(`👻 Simulated ${count} impressions! Credits updated.`, 'info');
    window.dispatchEvent(new CustomEvent('gbe:stateChanged'));
  }
}

/**
 * Maps a ledger entry type + reason to a human-readable label.
 * @param {string} _type  'earn' | 'spend' (unused — kept for call-site clarity)
 * @param {string} reason
 */
function formatLedgerReason(_type, reason) {
  switch (reason) {
    case 'starter_bonus':          return 'Starter bonus';
    case 'banner_displayed':       return 'Banner displayed on your site';
    case 'banner_shown_elsewhere': return 'Your banner shown elsewhere';
    default:                       return reason.replace(/_/g, ' ');
  }
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
