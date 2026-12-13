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

/**
 * Add ?ref=<ref> to a link to one of DeskGrid's own pages (same site, .html or folder),
 * unless it already has a ref. Other sites, #anchors, downloads and mailto: are left alone.
 * Pure: href and base are strings. Returns the new href (or the old one unchanged).
 */
export function withRef(href, ref, base) {
  if (!ref || !href || href.startsWith('#')) return href;
  let u;
  try {
    u = new URL(href, base);
  } catch {
    return href;
  }
  const b = new URL(base);
  if (u.origin !== b.origin || !/^https?:$/.test(u.protocol)) return href;
  if (!/(\.html|\/)$/.test(u.pathname) || u.searchParams.has('ref')) return href;
  const i = href.indexOf('#');
  const [path, hash] = i < 0 ? [href, ''] : [href.slice(0, i), href.slice(i)];
  return `${path}${path.includes('?') ? '&' : '?'}ref=${encodeURIComponent(ref)}${hash}`;
}

// Keep the channel tag on every internal link, including ones opened in a new tab
// (sessionStorage doesn't follow those). Done at click time, so links drawn later count too.
function carryRefOnClicks() {
  const tag = (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || a.hasAttribute('download')) return;
    const next = withRef(a.getAttribute('href'), currentRef(), location.href);
    if (next !== a.getAttribute('href')) a.setAttribute('href', next);
  };
  // click = normal and Ctrl/Cmd-click; auxclick = middle-click; contextmenu = "Open in new tab".
  for (const type of ['click', 'auxclick', 'contextmenu']) document.addEventListener(type, tag, true);
}

// `fallbackRef` tags a visit that arrived with no tag (e.g. a guide page found through search),
// so clicks onward still say where they came from. A tag the visitor brought always wins.
export function startAnalytics(fallbackRef = '') {
  try {
    if (!currentRef() && fallbackRef) sessionStorage.setItem(REF_KEY, fallbackRef.replace(/[^a-z0-9-]/gi, '').slice(0, 40));
    carryRefOnClicks();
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
