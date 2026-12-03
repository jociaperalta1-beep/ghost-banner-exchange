// Ghost Banner Exchange — site registration component

import { uid }         from '../lib/uid.js';
import { readKey, writeKey } from '../lib/storage.js';
import { KEYS, STARTER_CREDITS } from '../lib/constants.js';
import { showToast }   from './toast.js';
import { appendEntry } from '../core/ledger.js';

/**
 * Initialises the registration section.
 * - If an identity already exists, dispatches gbe:registered immediately.
 * - Otherwise renders the form and handles submission.
 *
 * @param {HTMLElement} section — the #register section element
 */
export function initRegister(section) {
  const existing = readKey(KEYS.identity, null);
  if (existing) {
    window.dispatchEvent(new CustomEvent('gbe:registered', { detail: existing }));
    return;
  }

  renderForm(section);
}

function renderForm(section) {
  section.innerHTML = `
    <h2 class="section-heading glow-text-green">☠ Join the Exchange</h2>
    <p class="mb-1" style="font-size:17px;color:var(--gbe-gray);">
      Register your haunted corner of the web and start trading banner impressions.
    </p>
    <form class="gbe-form" id="register-form" novalidate>
      <div class="gbe-field">
        <label class="gbe-label" for="reg-site-name">Site Name</label>
        <input class="gbe-input" type="text" id="reg-site-name" name="siteName"
               autocomplete="off" required maxlength="80"
               placeholder="Mortimer's Curiosities" aria-describedby="reg-name-err"/>
        <span class="gbe-error" id="reg-name-err" aria-live="polite"></span>
      </div>

      <div class="gbe-field">
        <label class="gbe-label" for="reg-site-url">Site URL</label>
        <input class="gbe-input" type="url" id="reg-site-url" name="siteUrl"
               autocomplete="url" required
               placeholder="https://your-haunted-site.example"
               aria-describedby="reg-url-err"/>
        <span class="gbe-error" id="reg-url-err" aria-live="polite"></span>
      </div>

      <button type="submit" class="gbe-btn gbe-btn-primary" id="reg-submit-btn">
        ⚰ Raise from the Dead
      </button>
    </form>
  `;

  const form    = section.querySelector('#register-form');
  const nameErr = section.querySelector('#reg-name-err');
  const urlErr  = section.querySelector('#reg-url-err');

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const siteName = form.siteName.value.trim();
    const siteUrl  = form.siteUrl.value.trim();

    // Clear errors
    nameErr.textContent = '';
    urlErr.textContent  = '';

    let valid = true;

    if (!siteName) {
      nameErr.textContent = 'Site name is required.';
      valid = false;
    }

    if (!siteUrl || (!siteUrl.startsWith('http://') && !siteUrl.startsWith('https://'))) {
      urlErr.textContent = 'URL must start with http:// or https://';
      valid = false;
    }

    if (!valid) return;

    const siteId = uid();
    const now    = Date.now();

    const identity = { siteId, siteName, siteUrl, registeredAt: now };

    // Add to members list
    const members = readKey(KEYS.members, []);
    const member  = {
      siteId,
      siteName,
      siteUrl,
      bannerIds:    [],
      registeredAt: now,
      active:       true,
      seed:         false,
    };
    members.push(member);
    writeKey(KEYS.members, members);
    writeKey(KEYS.identity, identity);

    // Append 10 starter bonus ledger entries (1 × 10 = 10 credits)
    let ledger = readKey(KEYS.ledger, []);
    for (let i = 0; i < STARTER_CREDITS; i++) {
      ledger = appendEntry(ledger, {
        siteId,
        type:   'earn',
        amount: 1,
        reason: 'starter_bonus',
      });
    }
    writeKey(KEYS.ledger, ledger);

    showToast('⚰ Welcome to the Ghost Banner Exchange! You have 10 starter credits.', 'info');

    window.dispatchEvent(new CustomEvent('gbe:registered', { detail: identity }));
  });
}
