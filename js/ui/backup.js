// Backup window: export My Active View (JSON / CSV), paste rows from a spreadsheet, and import a JSON backup.
// v1 has no accounts and no server sync, so this is how a user keeps or moves a list.
import { h } from './dom.js';
import { actions, freeUsage, pasteRoom, fitRows } from '../core/store.js';
import { exportJSON, exportCSV, parseImport, activeCount } from '../core/backup.js';
import { parseSheet } from '../core/sheet.js';
import { isoDate } from '../core/dates.js';
import { copyText, downloadText } from './clipboard.js';

// Dialog-local state survives re-renders (a toast re-renders the whole page).
const EMPTY = () => ({ text: '', result: null, error: '', sheet: '', sheetResult: null, sheetError: '', focused: false });
let draft = EMPTY();
export function resetBackupDialog() {
  draft = EMPTY();
}

export function backupDialog(s, rerender) {
  const mine = s.workspaces.mine;
  const stamp = isoDate(new Date());
  const n = mine.items.length;

  const dl = (kind) => {
    const ok =
      kind === 'json'
        ? downloadText(`deskgrid-backup-${stamp}.json`, exportJSON(mine, new Date(), s.customTopics), 'application/json')
        : downloadText(`deskgrid-${stamp}.csv`, exportCSV(mine.items), 'text/csv');
    actions.toast(ok ? 'Download started' : "Downloads are blocked here. Use Copy JSON instead.");
  };
  const copyJSON = async () => actions.toast((await copyText(exportJSON(mine, new Date(), s.customTopics))) ? 'Backup copied. Paste it into a file to keep it.' : "Couldn't copy here.");

  const check = (text) => {
    draft.text = text;
    const r = parseImport(text, { fallbackOwner: s.me, today: stamp });
    draft.result = r.ok ? r : null;
    draft.error = r.ok ? '' : r.error;
    rerender();
  };
  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      draft.error = 'That file is over 5 MB, which is too big for a DeskGrid backup.';
      return rerender();
    }
    check(await file.text());
  };
  const apply = () => {
    const r = actions.importItems(draft.result);
    if (r.ok) resetBackupDialog();
    else {
      draft.error = r.error;
      rerender();
    }
  };

  // Paste from a spreadsheet: check → preview → add.
  const checkSheet = () => {
    const r = parseSheet(draft.sheet, { fallbackOwner: s.me, today: stamp });
    draft.sheetResult = r.ok ? r : null;
    draft.sheetError = r.ok ? '' : r.error;
    rerender();
  };
  const addSheet = (list = draft.sheetResult.items) => {
    const r = actions.appendItems(list);
    if (r.ok) resetBackupDialog();
    else {
      draft.sheetError = r.error;
      rerender();
    }
  };
  const sheetBox = h('textarea', {
    rows: '4',
    placeholder: 'Item\tOwner\tStatus\tDue\nCall back about the driveway quote\tMe\tWaiting\t12/12/2026',
    'aria-label': 'Rows pasted from a spreadsheet',
    onInput: (e) => (draft.sheet = e.target.value),
  });
  sheetBox.value = draft.sheet;
  // Opened from "Paste from a spreadsheet": put the cursor in the paste box once.
  if (s.modalReason === 'paste' && !draft.focused) {
    draft.focused = true;
    setTimeout(() => sheetBox.isConnected && sheetBox.focus(), 0);
  }
  const sr = draft.sheetResult;
  const room = sr ? pasteRoom(freeUsage(s), activeCount(sr.items)) : null;
  // Over the free limit: offer the rows that fit (sheet order), then the unlock.
  const fit = sr && !room.fits ? fitRows(sr.items, room.left) : null;
  const fitActive = fit ? activeCount(fit) : 0;
  const LABELS = { title: 'Item', contact: 'Customer', status: 'Status', owner: 'Owner', priority: 'Priority', category: 'Category', nextStep: 'Next step', nextDue: 'Due', lastTouch: 'Last touch', waitingSince: 'Waiting since', closedAt: 'Closed', note: 'Note' };

  const paste = h('textarea', { rows: '4', placeholder: 'Or paste the backup JSON here', 'aria-label': 'Backup JSON', onInput: (e) => (draft.text = e.target.value) });
  paste.value = draft.text;

  const r = draft.result;
  return h(
    'div',
    { class: 'modal modal-wide', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'backup-title' },
    h('button', { class: 'x', 'aria-label': 'Close', onClick: actions.closeModal }, '×'),
    h('span', { class: 'kicker' }, 'My Active View'),
    h('h2', { id: 'backup-title' }, 'Back up or move your list'),
    h(
      'p',
      { class: 'local-note' },
      'DeskGrid v1 runs only in this browser. There are no accounts and no server sync yet, so clearing browser data, or opening DeskGrid on another computer, starts an empty list. Export a backup to keep your work or move it.',
    ),
    h('h3', { class: 'mh' }, 'Export'),
    h('p', { class: 'muted small' }, `${n} item${n === 1 ? '' : 's'} (${activeCount(mine.items)} active). JSON keeps everything, including custom topics, and can be imported again. CSV opens in a spreadsheet; to bring rows back, paste them below.`),
    h(
      'div',
      { class: 'btn-row' },
      h('button', { class: 'btn btn-dark', disabled: !n, onClick: () => dl('json') }, 'Download JSON'),
      h('button', { class: 'btn btn-ghost', disabled: !n, onClick: () => dl('csv') }, 'Download CSV'),
      h('button', { class: 'btn btn-ghost', disabled: !n, onClick: copyJSON }, 'Copy JSON'),
    ),
    h(
      'p',
      { class: 'muted small sync-note' },
      "Sending it to a teammate? They import it in their own browser. After that you have two separate lists: changes don't sync between you.",
    ),
    h('h3', { class: 'mh' }, 'Paste from a spreadsheet'),
    h(
      'p',
      { class: 'muted small' },
      'In Excel or Google Sheets, select your rows (with the header row if you have one), copy, and paste here. Columns DeskGrid reads: Item, Customer, Owner, Status, Priority, Category, Next step, Due, Last touch, Note. No header row? Column A becomes the item. CSV text works too. These rows are added to your list; nothing is replaced.',
    ),
    sheetBox,
    h('div', { class: 'btn-row' }, h('button', { class: 'btn btn-ghost', onClick: checkSheet }, 'Check rows')),
    draft.sheetError ? h('p', { class: 'modal-msg', role: 'alert' }, draft.sheetError) : null,
    sr
      ? h(
          'div',
          { class: 'confirm' },
          h(
            'p',
            {},
            h('strong', {}, `Found ${sr.items.length} row${sr.items.length === 1 ? '' : 's'} (${activeCount(sr.items)} active).`),
            sr.skipped ? ` ${sr.skipped} without an item name were skipped.` : '',
            sr.header ? ` Columns used: ${sr.header.map((f) => LABELS[f] || f).join(', ')}.` : ' No header row found, so column A is the item.',
          ),
          h('ul', { class: 'muted small' }, sr.items.slice(0, 5).map((it) => h('li', {}, `${it.title} · ${it.status}${it.nextDue ? ` · due ${it.nextDue}` : ''}`))),
          sr.items.length > 5 ? h('p', { class: 'muted small' }, `…and ${sr.items.length - 5} more.`) : null,
          room.show ? h('p', { class: `small ${room.fits ? 'muted' : 'modal-msg'}`, role: room.fits ? null : 'alert' }, room.line) : null,
          h(
            'div',
            { class: 'btn-row' },
            room.fits
              ? h('button', { class: 'btn btn-dark', onClick: () => addSheet() }, `Add ${sr.items.length} to my list`)
              : fitActive
                ? h('button', { class: 'btn btn-dark', onClick: () => addSheet(fit) }, `Add the first ${fitActive} that fit`)
                : null,
            room.fits ? null : h('button', { class: 'btn btn-lime', onClick: () => actions.openUnlock('paste') }, 'Unlock for all rows'),
            h('button', { class: 'btn btn-ghost', onClick: () => ((draft.sheet = ''), (draft.sheetResult = null), (draft.sheetError = ''), rerender()) }, 'Cancel'),
          ),
        )
      : null,
    h('h3', { class: 'mh' }, 'Import a DeskGrid backup'),
    h('p', { class: 'muted small' }, 'Choose a DeskGrid JSON backup. Importing replaces the list in My Active View on this browser.'),
    h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Backup file', onChange: onFile }),
    paste,
    h('div', { class: 'btn-row' }, h('button', { class: 'btn btn-ghost', onClick: () => check(draft.text) }, 'Check pasted backup')),
    draft.error ? h('p', { class: 'modal-msg', role: 'alert' }, draft.error) : null,
    r
      ? h(
          'div',
          { class: 'confirm' },
          h(
            'p',
            {},
            h('strong', {}, `Found ${r.items.length} item${r.items.length === 1 ? '' : 's'} (${activeCount(r.items)} active).`),
            r.skipped ? ` ${r.skipped} without a title were skipped.` : '',
            n ? ` This replaces the ${n} item${n === 1 ? '' : 's'} you have now. Export first if you want to keep them.` : '',
          ),
          h(
            'div',
            { class: 'btn-row' },
            h('button', { class: 'btn btn-dark', onClick: apply }, n ? `Replace my list with ${r.items.length}` : `Import ${r.items.length}`),
            h('button', { class: 'btn btn-ghost', onClick: () => (resetBackupDialog(), rerender()) }, 'Cancel'),
          ),
        )
      : null,
  );
}

