// Make DeskGrid installable (desktop / phone / Microsoft Store) and usable offline.
export function startPwa() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
