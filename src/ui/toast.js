// Ghost Banner Exchange — toast notification system

const TOAST_DURATION_MS = 3000;

let container = null;

function getContainer() {
  if (!container) {
    container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'false');
      document.body.appendChild(container);
    }
  }
  return container;
}

/**
 * Displays a toast notification that auto-removes after 3 s.
 *
 * @param {string} message
 * @param {'info'|'error'|'warn'} [type='info']
 */
export function showToast(message, type = 'info') {
  const c = getContainer();
  const toast = document.createElement('div');
  toast.className = `toast${type !== 'info' ? ` ${type}` : ''}`;
  toast.setAttribute('role', 'status');
  toast.textContent = message;

  c.appendChild(toast);

  // Remove immediately (no fade) if reduced-motion is preferred
  const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const delay = TOAST_DURATION_MS;

  setTimeout(() => {
    toast.remove();
  }, delay);
}
