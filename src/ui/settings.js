// Ghost Banner Exchange — data portability (settings section)

import { readKey, writeKey, clearAllKeys, exportAll, importAll } from '../lib/storage.js';
import { KEYS, SCHEMA_VERSION } from '../lib/constants.js';
import { migrate }  from '../core/schema.js';
import { showToast } from './toast.js';

/**
 * Renders the Settings section UI.
 *
 * @param {HTMLElement} section
 */
export function initSettings(section) {
  section.innerHTML = `
    <h2 class="section-heading glow-text-orange">⚙ Settings</h2>

    <div class="settings-actions">

      <!-- Export -->
      <div class="settings-block">
        <h3>📤 Export Data</h3>
        <p>Download a full backup of all your Ghost Banner Exchange data as a JSON file.</p>
        <button class="gbe-btn gbe-btn-secondary" id="export-btn">
          📤 Export Backup
        </button>
      </div>

      <!-- Import -->
      <div class="settings-block">
        <h3>📥 Import Data</h3>
        <p>Restore from a previously exported backup file. This overwrites all current data.</p>
        <div class="gbe-field">
          <label class="gbe-label" for="import-file">Choose backup file (.json)</label>
          <input class="gbe-input" type="file" id="import-file" accept="application/json,.json"
                 aria-describedby="import-status"/>
        </div>
        <button class="gbe-btn gbe-btn-secondary mt-1" id="import-btn">
          📥 Import Backup
        </button>
        <p class="gbe-warning mt-1" id="import-status" aria-live="polite"></p>
      </div>

      <!-- Reset -->
      <div class="settings-block">
        <h3>💀 Reset All Data</h3>
        <p>Permanently delete all data and return to the registration screen.</p>
        <button class="gbe-btn gbe-btn-danger" id="reset-btn">
          💀 Reset Everything
        </button>
      </div>

    </div>
  `;

  const exportBtn    = section.querySelector('#export-btn');
  const importFile   = section.querySelector('#import-file');
  const importBtn    = section.querySelector('#import-btn');
  const importStatus = section.querySelector('#import-status');
  const resetBtn     = section.querySelector('#reset-btn');

  // ── Export ──────────────────────────────────────────────────────────────
  exportBtn.addEventListener('click', () => {
    const data     = exportAll();
    const json     = JSON.stringify(data, null, 2);
    const isoDate  = new Date().toISOString().slice(0, 10);
    const filename = `ghost-banner-exchange-backup-${isoDate}.json`;

    const blob = new Blob([json], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);

    showToast(`📤 Backup downloaded as ${filename}`, 'info');
  });

  // ── Import ──────────────────────────────────────────────────────────────
  importBtn.addEventListener('click', () => {
    importStatus.textContent = '';
    const file = importFile.files?.[0];
    if (!file) {
      importStatus.textContent = 'Please choose a JSON file to import.';
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      let raw;
      try {
        raw = JSON.parse(e.target.result);
      } catch {
        importStatus.textContent = 'Invalid JSON file — could not parse.';
        showToast('Import failed: invalid JSON.', 'error');
        return;
      }

      // Expect the exported format: { 'gbe:key': value, ... }
      const schemaVersion = raw[KEYS.schemaVersion] ?? raw.schemaVersion;
      if (schemaVersion === undefined) {
        importStatus.textContent = 'Missing schemaVersion field — this does not look like a valid backup.';
        showToast('Import aborted: missing schemaVersion.', 'error');
        return;
      }

      const { data, warning } = migrate(raw, SCHEMA_VERSION);

      if (warning) {
        showToast(`⚠ ${warning}`, 'warn');
      }

      // Write all gbe: keys from the migrated data
      importAll(data);

      importStatus.textContent = '';
      showToast('📥 Backup imported successfully. Reloading…', 'info');

      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('gbe:stateChanged'));
        // Reload to registration/dashboard based on identity presence
        const identity = readKey(KEYS.identity, null);
        if (identity) {
          window.location.hash = '#dashboard';
        } else {
          window.location.hash = '#register';
        }
        window.location.reload();
      }, 1200);
    };

    reader.onerror = () => {
      importStatus.textContent = 'Could not read file.';
      showToast('Import failed: could not read file.', 'error');
    };

    reader.readAsText(file);
  });

  // ── Reset ───────────────────────────────────────────────────────────────
  resetBtn.addEventListener('click', () => {
    if (!window.confirm(
      '☠ Are you absolutely sure?\n\nThis will permanently erase all your Ghost Banner Exchange data — members, banners, credits, events, everything.\n\nThere is no undo.'
    )) return;

    clearAllKeys();
    showToast('💀 All data reset. Reloading…', 'warn');
    setTimeout(() => {
      window.location.hash = '#register';
      window.location.reload();
    }, 1000);
  });
}
