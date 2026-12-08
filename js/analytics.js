// Anonymous visit counts via GoatCounter: no cookies, no personal data.
// It counts page views and three events only. Item, note or list data is never sent.
// Off when CONFIG.goatcounter is empty, and GoatCounter itself skips localhost.
import { CONFIG } from './config.js';

const REF_KEY = 'deskgrid.ref';

// The channel tag from ?ref=..., kept for this tab so landing → app visits keep it.
export function currentRef() {
  try {
    const q = new URLSearchParams(location.search).get('ref');
    if (q) {
      const ref = q.replace(/[^a-z0-9-]/gi, '').slice(0, 40);
      sessionStorage.setItem(REF_KEY, ref);
      return ref;
    }
    return sessionStorage.getItem(REF_KEY) || '';
  } catch {
    return '';
  }
}

export function startAnalytics() {
  try {
    currentRef();
    if (!CONFIG.goatcounter || document.querySelector('script[data-goatcounter]')) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = CONFIG.goatcounter;
    document.head.appendChild(s);
  } catch {
    /* counting is optional */
  }
}

// Events: 'app-open', 'unlock-open', 'checkout-click-<plan>', 'license-ok-<plan>'.
// Recorded as "<event>/<ref>" so each channel can be read separately.
export function track(name, tries = 10) {
  try {
    if (!CONFIG.goatcounter) return;
    const gc = window.goatcounter;
    if (!gc || !gc.count) {
      if (tries > 0) setTimeout(() => track(name, tries - 1), 500);
      return;
    }
    const ref = currentRef() || 'direct';
    gc.count({ path: `${name}/${ref}`, title: name, event: true });
  } catch {
    /* counting is optional */
  }
}
