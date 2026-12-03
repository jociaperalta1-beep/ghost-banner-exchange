// Ghost Banner Exchange — stats dashboard component

import { readKey, writeKey } from '../lib/storage.js';
import { KEYS }              from '../lib/constants.js';
import { formatDate, startOfDay } from '../lib/date.js';
import { getBalance }        from '../core/ledger.js';
import { selectBanner }      from '../core/rotation.js';
import { appendEvent }       from '../core/events.js';
import { showToast }         from './toast.js';

/** Returns the last N calendar days as 'YYYY-MM-DD' strings, oldest first */
function lastNDays(n) {
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    days.push(formatDate(d.getTime()));
  }
  return days;
}

function drawChart(canvas, days, servedData, receivedData, reducedMotion) {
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
    const svH = (sv / maxVal) * chartH;
    ctx.fillStyle = 'rgba(57, 255, 20, 0.75)';
    ctx.fillRect(x + slotW * 0.05, 10 + chartH - svH, barW, svH);

    // Received (orange)
    const rc = receivedData[i] ?? 0;
    const rcH = (rc / maxVal) * chartH;
    ctx.fillStyle = 'rgba(255, 122, 0, 0.75)';
    ctx.fillRect(x + slotW * 0.05 + barW + 2, 10 + chartH - rcH, barW, rcH);

    // X-axis label (abbreviated date)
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
 * Renders and re-renders the dashboard section.
 *
 * @param {HTMLElement} section
 * @param {{ siteId: string, siteName: string }} identity
 */
export function initDashboard(section, identity) {
  function render() {
    const events = readKey(KEYS.events, []);
    const ledger = readKey(KEYS.ledger, []);
    const { siteId } = identity;

    // Compute stats
    const served   = events.filter(e => e.hostSiteId   === siteId && e.type === 'impression').length;
    const received = events.filter(e => e.bannerSiteId === siteId && e.type === 'impression').length;
    const clicks   = events.filter(e => e.bannerSiteId === siteId && e.type === 'click').length;
    const ctr      = received > 0 ? ((clicks / received) * 100).toFixed(2) : '0.00';
    const balance  = Math.max(0, getBalance(ledger, siteId));

    // 7-day chart data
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

    const hasEvents = events.some(e =>
      (e.hostSiteId === siteId || e.bannerSiteId === siteId)
    );

    // Last 10 ledger entries for this site (newest first)
    const myLedger = ledger
      .filter(e => e.siteId === siteId)
      .slice(-10)
      .reverse();

    section.innerHTML = `
      <h2 class="section-heading glow-text-orange">📊 Haunting Dashboard</h2>

      <p style="font-size:16px;color:var(--gbe-gray);margin-bottom:1rem;">
        Welcome back, <span style="color:var(--gbe-green)">${identity.siteName}</span>
      </p>

      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-value glow-text-green">${balance}</span>
          <span class="stat-label">Credits</span>
        </div>
        <div class="stat-card">
          <span class="stat-value">${served}</span>
          <span class="stat-label">Banners Served</span>
        </div>
        <div class="stat-card">
          <span class="stat-value">${received}</span>
          <span class="stat-label">Your Impressions</span>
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
        Every banner you display earns you 1 credit. Every time your banner is shown, it costs 1 credit.
        The exchange is perfectly balanced — your display rate matches your exposure rate.
      </div>

      ${hasEvents ? `
        <div class="chart-container">
          <p class="pixel-text" style="font-size:0.45rem;color:var(--gbe-gray);margin-bottom:0.5rem;">
            7-Day Activity
          </p>
          <canvas id="dashboard-chart" width="680" height="160"
                  aria-label="7-day impressions bar chart"
                  role="img"
                  style="width:100%;max-width:680px;height:auto;"></canvas>
        </div>
      ` : `
        <div class="empty-state gbe-card">
          <img src="assets/img/tombstone.svg" alt="Tombstone" aria-hidden="true"/>
          <p class="pixel-text" style="font-size:0.5rem;color:var(--gbe-muted);">
            No haunting recorded yet.
          </p>
          <p style="font-size:16px;color:var(--gbe-gray);margin-top:0.5rem;">
            Embed the widget on your site and impress will start appearing here.
          </p>
        </div>
      `}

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
              ${myLedger.map(e => `
                <tr>
                  <td class="${e.type}">${e.type === 'earn' ? '▲ Earn' : '▼ Spend'}</td>
                  <td>${e.amount}</td>
                  <td>${e.reason.replace(/_/g, ' ')}</td>
                  <td>${formatDate(e.ts)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `}
      </div>
    `;

    // Draw chart if events exist
    if (hasEvents) {
      const canvas      = section.querySelector('#dashboard-chart');
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      drawChart(canvas, days, servedData, receivedData, reducedMotion);
    }

    // Demo haunt button
    const hauntBtn    = section.querySelector('#haunt-demo-btn');
    const hauntStatus = section.querySelector('#haunt-demo-status');
    if (hauntBtn) {
      hauntBtn.addEventListener('click', () => runDemoHaunt(siteId, hauntStatus));
    }
  }

  render();

  // Re-render on state changes
  window.addEventListener('gbe:stateChanged', render);
  window.addEventListener('gbe:bannerSaved',  render);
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
