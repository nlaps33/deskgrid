// Backup window: export My Active View (JSON / CSV) and import a JSON backup.
// v1 has no accounts and no server sync, so this is how a user keeps or moves a list.
import { h } from './dom.js';
import { actions } from '../core/store.js';
import { exportJSON, exportCSV, parseImport, activeCount } from '../core/backup.js';
import { isoDate } from '../core/dates.js';
import { copyText, downloadText } from './clipboard.js';

// Dialog-local state survives re-renders (a toast re-renders the whole page).
let draft = { text: '', result: null, error: '' };
export function resetBackupDialog() {
  draft = { text: '', result: null, error: '' };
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
    h('p', { class: 'muted small' }, `${n} item${n === 1 ? '' : 's'} (${activeCount(mine.items)} active). JSON keeps everything, including custom topics, and can be imported again. CSV opens in a spreadsheet but can't be imported.`),
    h(
      'div',
      { class: 'btn-row' },
      h('button', { class: 'btn btn-dark', disabled: !n, onClick: () => dl('json') }, 'Download JSON'),
      h('button', { class: 'btn btn-ghost', disabled: !n, onClick: () => dl('csv') }, 'Download CSV'),
      h('button', { class: 'btn btn-ghost', disabled: !n, onClick: copyJSON }, 'Copy JSON'),
    ),
    h('h3', { class: 'mh' }, 'Import'),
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

