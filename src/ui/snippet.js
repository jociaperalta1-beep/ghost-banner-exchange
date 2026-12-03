// Ghost Banner Exchange — embed snippet display and copy component

import { showToast } from './toast.js';

/**
 * Builds the embed snippet string.
 * The base URL is computed at runtime from `location` so it works on any host/sub-path.
 *
 * @param {string} siteId
 * @returns {string}
 */
export function buildSnippet(siteId) {
  // Derive the base URL: strip the filename from the current path
  const { origin, pathname } = window.location;
  const base = origin + pathname.substring(0, pathname.lastIndexOf('/') + 1);
  const widgetUrl = `${base}widget.html?host=${encodeURIComponent(siteId)}`;

  return `<!-- Ghost Banner Exchange -->
<iframe
  src="${widgetUrl}"
  width="468" height="60"
  style="border:none;display:block;"
  title="Ghost Banner Exchange"
  loading="lazy"
></iframe>
<a href="${base}index.html" style="font-size:10px;color:#39ff14;">
  Ghost Banner Exchange 👻
</a>`.trim();
}

/**
 * Renders the embed snippet UI into `container`.
 *
 * @param {HTMLElement} container
 * @param {string}      siteId
 */
export function initSnippet(container, siteId) {
  const snippet = buildSnippet(siteId);

  container.innerHTML = `
    <div class="gbe-card">
      <h3 class="pixel-text" style="font-size:0.5rem;color:var(--gbe-orange);margin-bottom:0.75rem;">
        📋 Your Embed Snippet
      </h3>
      <p style="font-size:16px;color:var(--gbe-gray);margin-bottom:0.5rem;">
        Paste this into the HTML of any page where you want to show the exchange widget.
      </p>
      <div class="snippet-box">
        <textarea class="snippet-textarea" id="snippet-textarea"
                  readonly rows="8"
                  aria-label="Embed snippet code — select all to copy"
                  spellcheck="false">${snippet}</textarea>
      </div>
      <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap;margin-top:0.5rem;">
        <button class="gbe-btn gbe-btn-secondary" id="snippet-copy-btn" aria-label="Copy embed snippet to clipboard">
          📋 Copy Snippet
        </button>
        <a class="gbe-btn gbe-btn-ghost" href="embed.html" target="_blank" rel="noopener"
           aria-label="Open embed preview page in a new tab">
          🔎 Preview Widget →
        </a>
      </div>
      <p class="gbe-warning" id="snippet-fallback-msg" aria-live="polite" style="display:none;margin-top:0.5rem;">
        Clipboard not available — the snippet text is selected above. Press Ctrl+C (or Cmd+C) to copy.
      </p>
      <div class="mt-1" style="font-size:14px;color:var(--gbe-muted);">
        Your site ID: <code style="color:var(--gbe-green)">${siteId}</code>
      </div>
    </div>
  `;

  const textarea    = container.querySelector('#snippet-textarea');
  const copyBtn     = container.querySelector('#snippet-copy-btn');
  const fallbackMsg = container.querySelector('#snippet-fallback-msg');

  copyBtn.addEventListener('click', async () => {
    fallbackMsg.style.display = 'none';

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(snippet);
        showToast('📋 Snippet copied to clipboard!', 'info');
        return;
      } catch {
        // fall through to textarea select fallback
      }
    }

    // Fallback: select text
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    fallbackMsg.style.display = 'block';
    showToast('Select the snippet and press Ctrl+C to copy.', 'warn');
  });
}
