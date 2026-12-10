// Entry point: wires each screen region to the store. Every region re-renders from state.
import { startPwa } from './pwa.js';
import { getState, subscribe, actions, activeTopics } from './core/store.js';
import { topicFromParam } from './core/topics.js';
import { renderHeader, renderBanner, renderPace } from './ui/header.js';
import { renderFilters, renderTriggers } from './ui/filters.js';
import { renderAttention } from './ui/attention.js';
import { renderGrid } from './ui/grid.js';
import { renderDrawer } from './ui/drawer.js';
import { renderValue, renderModal, renderDisclaimer } from './ui/conversion.js';
import { startAnalytics, track } from './analytics.js';

const $ = (id) => document.getElementById(id);

const regions = [
  [renderHeader, $('header')],
  [renderBanner, $('banner')],
  [renderPace, $('pace')],
  [renderFilters, $('filters')],
  [renderTriggers, $('triggers')],
  [renderAttention, $('attention')],
  [renderGrid, $('grid')],
  [renderDrawer, $('drawer')],
  [renderValue, $('value')],
  [renderModal, $('modal')],
];

let toastTimer;
function renderToast(s) {
  const el = $('toast');
  el.textContent = s.toast || '';
  el.classList.toggle('show', !!s.toast);
  if (s.toast) {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(actions.clearToast, 1800);
  }
}

function render(s) {
  for (const [fn, el] of regions) fn(s, el);
  renderToast(s);
}

renderDisclaimer($('disclaimer'));
subscribe(render);
render(getState());

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const s = getState();
  if (s.modal) actions.closeModal();
  else if (s.drawer) actions.closeDrawer();
});
$('modal').addEventListener('click', (e) => e.target === e.currentTarget && actions.closeModal());

startAnalytics();
track('app-open');
startPwa();

// Topic links (app.html?topic=site-access) open the board with that topic picked: its card shows
// and the grid filters to matching items. Unknown or locked topics are ignored. ?ref= is kept by analytics.js.
// Pricing buttons link to app.html?unlock=operator|bundle: open the unlock window on that tier.
try {
  const params = new URLSearchParams(location.search);
  const topic = topicFromParam(params.get('topic'), activeTopics());
  if (topic) actions.setFilter('topic', topic);
  const tier = params.get('unlock');
  if (tier === 'bundle') actions.openUnlock('packs');
  else if (tier === 'operator') actions.openUnlock('manual');
} catch {
  /* no-op */
}
