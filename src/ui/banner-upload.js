// Ghost Banner Exchange — banner file upload component

import { uid }              from '../lib/uid.js';
import { readKey, writeKey } from '../lib/storage.js';
import { KEYS, BANNER_WIDTH, BANNER_HEIGHT, BANNER_SIZE_WARN_BYTES } from '../lib/constants.js';
import { showToast }        from './toast.js';

/**
 * Renders the banner upload UI into `container`.
 *
 * @param {HTMLElement} container
 * @param {string}      siteId
 */
export function initBannerUpload(container, siteId) {
  container.innerHTML = `
    <div class="gbe-card">
      <h3 class="pixel-text" style="font-size:0.5rem;color:var(--gbe-orange);margin-bottom:0.75rem;">
        📎 Upload a Banner
      </h3>
      <p style="font-size:16px;color:var(--gbe-gray);margin-bottom:0.75rem;">
        Upload a 468×60 pixel image (PNG, GIF, or JPEG).
      </p>
      <div class="gbe-field">
        <label class="gbe-label" for="banner-file-input">Choose file</label>
        <input class="gbe-input" type="file" id="banner-file-input"
               accept="image/png,image/gif,image/jpeg"
               aria-describedby="banner-upload-err banner-upload-warn"/>
        <span class="gbe-error"   id="banner-upload-err"  aria-live="assertive"></span>
        <span class="gbe-warning" id="banner-upload-warn" aria-live="polite"></span>
      </div>
      <div id="banner-upload-preview" class="banner-preview-wrapper" style="display:none;">
        <p style="font-size:14px;color:var(--gbe-gray);margin-bottom:0.3rem;">Preview (actual size):</p>
        <img id="banner-preview-img" class="banner-preview-img banner-glow"
             alt="Banner preview" width="468" height="60"/>
      </div>
      <button class="gbe-btn gbe-btn-primary mt-1" id="banner-save-btn" disabled>
        💾 Save Banner
      </button>
    </div>
  `;

  const fileInput   = container.querySelector('#banner-file-input');
  const errEl       = container.querySelector('#banner-upload-err');
  const warnEl      = container.querySelector('#banner-upload-warn');
  const previewWrap = container.querySelector('#banner-upload-preview');
  const previewImg  = container.querySelector('#banner-preview-img');
  const saveBtn     = container.querySelector('#banner-save-btn');

  let pendingDataUrl = null;

  fileInput.addEventListener('change', () => {
    errEl.textContent   = '';
    warnEl.textContent  = '';
    previewWrap.style.display = 'none';
    saveBtn.disabled = true;
    pendingDataUrl   = null;

    const file = fileInput.files?.[0];
    if (!file) return;

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      if (img.naturalWidth !== BANNER_WIDTH || img.naturalHeight !== BANNER_HEIGHT) {
        errEl.textContent = `Image must be exactly ${BANNER_WIDTH}×${BANNER_HEIGHT} px. Yours is ${img.naturalWidth}×${img.naturalHeight}.`;
        return;
      }

      // Convert to data-URL
      const canvas = document.createElement('canvas');
      canvas.width  = BANNER_WIDTH;
      canvas.height = BANNER_HEIGHT;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      let dataUrl;
      try {
        dataUrl = canvas.toDataURL('image/png');
      } catch (err) {
        errEl.textContent = 'Could not read image data (security error). Try a local file.';
        return;
      }

      const bytes = dataUrl.length * 0.75; // base64 estimate
      if (bytes > BANNER_SIZE_WARN_BYTES) {
        warnEl.textContent = `⚠ Banner is ~${Math.round(bytes / 1024)} KB — over the 100 KB recommended limit. Consider using the in-browser generator instead. You may still save it.`;
      }

      pendingDataUrl            = dataUrl;
      previewImg.src            = dataUrl;
      previewWrap.style.display = 'block';
      saveBtn.disabled          = false;
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      errEl.textContent = 'Could not load image. Make sure it is a valid PNG, GIF, or JPEG.';
    };

    img.src = objectUrl;
  });

  saveBtn.addEventListener('click', () => {
    if (!pendingDataUrl) return;

    const bannerId = uid();
    const banner   = {
      bannerId,
      siteId,
      imageData: pendingDataUrl,
      width:     BANNER_WIDTH,
      height:    BANNER_HEIGHT,
      createdAt: Date.now(),
    };

    // Persist banner
    const banners = readKey(KEYS.banners, []);
    banners.push(banner);
    writeKey(KEYS.banners, banners);

    // Update member's bannerIds
    const members  = readKey(KEYS.members, []);
    const memberIdx = members.findIndex(m => m.siteId === siteId);
    if (memberIdx !== -1) {
      members[memberIdx].bannerIds.push(bannerId);
      writeKey(KEYS.members, members);
    }

    showToast('✅ Banner saved!', 'info');
    window.dispatchEvent(new CustomEvent('gbe:bannerSaved', { detail: { bannerId, siteId } }));

    // Reset
    fileInput.value          = '';
    pendingDataUrl           = null;
    previewWrap.style.display = 'none';
    saveBtn.disabled         = true;
    errEl.textContent        = '';
    warnEl.textContent       = '';
  });
}
