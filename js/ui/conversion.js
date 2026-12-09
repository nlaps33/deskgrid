// Conversion layer: before/after value strip, pricing (two one-time unlocks), unlock window
// (Gumroad checkout + license key), backup and topics windows, and the disclaimer.
import { h, mount } from './dom.js';
import { actions, freeUsage } from '../core/store.js';
import { startCheckout, verifyLicense, checkoutIsStub, licenseIsStub } from '../core/payments.js';
import { PLANS, planById } from '../data/plans.js';
import { backupDialog, resetBackupDialog } from './backup.js';
import { topicsDialog } from './topicsDialog.js';
import { track } from '../analytics.js';

const BEFORE = ['A spreadsheet with 60 rows and no idea which 5 matter today', '"Did anyone call them back?" in the group chat', "The know-how lives in one person's head"];
const AFTER = ['A queue that names who is waiting, what is overdue, and what is next', 'Every item shows its last touch and next step', 'Topic checklists put the know-how in front of whoever picks it up'];

export const LOCAL_NOTE = 'Your list lives in this browser only. No accounts, no sync. This license unlocks this browser. Use Export to back up or move your list.';
export const REPO_URL = 'https://github.com/nlaps33/deskgrid';
export const KEY_NOTE = 'Your license key is on your Gumroad receipt (on screen and by email). Paste it here to unlock this browser.';

export function renderValue(s, root) {
  mount(
    root,
    h(
      'div',
      { class: 'value' },
      h('div', { class: 'ba' }, h('h3', {}, 'Before'), h('ul', { class: 'ba-before' }, BEFORE.map((t) => h('li', {}, t)))),
      h('div', { class: 'ba' }, h('h3', {}, 'After DeskGrid'), h('ul', { class: 'ba-after' }, AFTER.map((t) => h('li', {}, t)))),
      priceCard(s),
    ),
  );
}

function priceCard(s) {
  const owned = s.license.unlocked ? planById(s.license.plan) : null;
  return h(
    'div',
    { class: 'price' },
    h('span', { class: 'kicker' }, 'One-time unlock · no subscription'),
    PLANS.map((p) =>
      h(
        'div',
        { class: 'tier-mini' },
        h('div', { class: 'tier-mini-hd' }, h('strong', {}, p.name), h('span', { class: 'price-v' }, `$${p.price}`)),
        h('p', { class: 'muted small' }, p.features.join(' · ')),
      ),
    ),
    h('p', { class: 'muted small' }, 'Data stays in this browser; no accounts or sync yet.'),
    owned && owned.id === 'bundle'
      ? h('span', { class: 'pill pill-ok' }, `${owned.name} unlocked`)
      : h('button', { class: 'btn btn-lime', onClick: () => actions.openUnlock('manual') }, owned ? 'Upgrade to the Bundle' : 'Compare unlocks'),
  );
}

let lastModal = null;
let chosen = 'operator'; // which tier is selected in the unlock window
export function renderModal(s, root) {
  const open = ['unlock', 'backup', 'topics'].includes(s.modal);
  root.classList.toggle('open', open);
  // A re-render of the same window keeps its scroll, so "Check rows" doesn't jump back to the top.
  const keepScroll = open && s.modal === lastModal ? root.querySelector('.modal')?.scrollTop || 0 : 0;
  if (s.modal === 'backup' && lastModal !== 'backup') resetBackupDialog();
  if (s.modal === 'unlock' && lastModal !== 'unlock') chosen = s.modalReason === 'packs' ? 'bundle' : 'operator';
  if (s.modal === 'unlock' && lastModal !== 'unlock') track('unlock-open');
  lastModal = s.modal;
  if (!open) return mount(root);
  const rerender = () => renderModal(s, root);
  if (s.modal === 'backup') mount(root, backupDialog(s, rerender));
  else if (s.modal === 'topics') mount(root, topicsDialog(s, rerender));
  else mount(root, unlockDialog(s, rerender));
  const box = keepScroll && root.querySelector('.modal');
  if (box) box.scrollTop = keepScroll;
}

function unlockDialog(s, rerender) {
  const u = freeUsage(s);
  const owned = s.license.unlocked ? planById(s.license.plan) : null;
  const plan = planById(chosen);
  const msg = h('p', { class: 'modal-msg', role: 'status' });
  const keyInput = h('input', { type: 'text', placeholder: 'License key', 'aria-label': 'License key', autocomplete: 'off' });

  const onCheckout = async () => {
    track(`checkout-click-${plan.id}`);
    const r = await startCheckout({ plan: plan.id, reason: s.modalReason || 'manual' });
    if (!r.ok) {
      msg.textContent = r.message;
      return;
    }
    // New tab, so this window (and its license box) is still here after paying.
    const w = window.open(r.url, '_blank');
    if (!w) {
      window.location.assign(r.url); // pop-up blocked: go there in this tab
      return;
    }
    w.opener = null;
    msg.textContent = 'Gumroad checkout opened in a new tab. After paying, paste your license key below.';
  };
  const onKey = async (e) => {
    e.preventDefault();
    msg.textContent = 'Checking the key with Gumroad…';
    const r = await verifyLicense(keyInput.value);
    if (r.valid) track(`license-ok-${r.plan}`);
    if (r.valid) actions.setLicense({ unlocked: true, key: keyInput.value.trim(), plan: r.plan });
    else msg.textContent = r.message;
  };

  const intro = {
    limit: [`You've reached the free limit`, `My Active View holds ${u.limit} active items for free. Nothing is lost, and you have three ways forward:`],
    topics: ['Custom topics come with either unlock', 'Write your own checklists, standard notes and watch-outs, and DeskGrid will bring them up whenever an item mentions them.'],
    packs: ['Get the three starter packs', 'The $44 Crew + Topic Pack Bundle adds ready-made topics for Field & Site Ops, Client & Quote Follow-Ups and Service/Dispatch.'],
    paste: [`Your sheet is bigger than the free ${u.limit}`, `Free holds ${u.limit} active items. Add what fits, or close finished items to make room. To bring in every row, pay once:`],
    manual: [`Need more than ${u.limit} items?`, `Free covers ${u.limit} active items. Pay once for no cap and your own checklists. Pick one:`],
  }[s.modalReason || 'manual'] || ['Unlock DeskGrid', ''];

  const tier = (p) =>
    h(
      'button',
      { class: `tier ${chosen === p.id ? 'on' : ''}`, type: 'button', 'aria-pressed': String(chosen === p.id), onClick: () => ((chosen = p.id), rerender()) },
      h('span', { class: 'tier-hd' }, h('strong', {}, p.name), h('span', { class: 'tier-price' }, `$${p.price}`)),
      h('span', { class: 'tier-sub' }, `One-time · ${p.blurb}`),
      h('ul', {}, p.features.map((f) => h('li', {}, f))),
      owned?.id === p.id ? h('span', { class: 'pill pill-ok' }, 'You have this') : null,
    );

  return h(
    'div',
    { class: 'modal modal-wide', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'unlock-title' },
    h('button', { class: 'x', 'aria-label': 'Close', onClick: actions.closeModal }, '×'),
    h('div', { class: 'modal-top' }, h('span', { class: 'kicker' }, 'One-time unlock')),
    h('h2', { id: 'unlock-title' }, intro[0]),
    h('p', {}, intro[1]),
    s.modalReason === 'limit' ? limitHelp(u) : null,
    h('div', { class: 'tiers' }, PLANS.map(tier)),
    h('p', { class: 'local-note' }, LOCAL_NOTE),
    h('button', { class: 'btn btn-lime wide', onClick: onCheckout, disabled: owned?.id === plan.id || owned?.id === 'bundle' }, `Unlock for $${plan.price} · one-time`),
    checkoutIsStub()
      ? null
      : h('p', { class: 'muted small' }, 'Secure checkout on Gumroad opens in a new tab. Gumroad handles the payment; DeskGrid never sees your card.'),
    h('h3', { class: 'mh' }, 'Have a license key?'),
    h('form', { class: 'key-form', onSubmit: onKey }, keyInput, h('button', { class: 'btn btn-dark', type: 'submit' }, 'Apply key')),
    licenseIsStub() ? null : h('p', { class: 'muted small' }, KEY_NOTE),
    msg,
    h('div', { class: 'modal-foot' }, h('button', { class: 'link', onClick: actions.openBackup }, 'Back up my list →')),
  );
}

// At the cap: the counts, and the two free ways out before the paid one.
function limitHelp(u) {
  return h(
    'div',
    { class: 'limit-help' },
    h('p', { class: 'limit-counts' }, h('strong', {}, `${u.used} active`), ` of ${u.limit} free · ${u.closed} closed (closed items don't count)`),
    h(
      'ol',
      {},
      h('li', {}, h('strong', {}, 'Close finished jobs. '), 'Open an item and click ', h('em', {}, 'Closed'), '. Each one frees a slot right away, and it stays in your history.'),
      h('li', {}, h('strong', {}, 'Back up your list. '), h('button', { class: 'link', onClick: actions.openBackup }, 'Export a backup'), ' (JSON or CSV) any time; it is free.'),
      h('li', {}, h('strong', {}, 'Or unlock once. '), 'Pay once for unlimited items: pick a tier below.'),
    ),
  );
}

export function renderDisclaimer(root) {
  mount(
    root,
    h(
      'p',
      {},
      h('strong', {}, 'Disclaimer: '),
      'DeskGrid is an organization and workflow aid. It is not legal, survey, engineering or other professional advice. Checklists and standard notes are examples to adapt; your own company policies and qualified professionals come first.',
    ),
  );
}
