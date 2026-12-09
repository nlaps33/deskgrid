// Master grid: status, assignee, last touchpoint, next step, notes. Click a row to open the drawer.
import { h, mount, slug } from './dom.js';
import { actions, items, activeTopics } from '../core/store.js';
import { filterItems, sortItems } from '../core/selectors.js';
import { relDay, daysFrom } from '../core/dates.js';

const COLS = [
  ['title', 'Item'],
  ['status', 'Status'],
  ['owner', 'Owner'],
  ['priority', 'Priority'],
  ['lastTouch', 'Last touch'],
  ['nextDue', 'Next step'],
  [null, 'Latest note'],
];

export function renderGrid(s, root) {
  const all = items(s);
  const rows = sortItems(filterItems(all, s.filters, activeTopics(s)), s.sort);

  const th = ([key, label]) =>
    h(
      'th',
      { scope: 'col', 'aria-sort': key && s.sort.key === key ? (s.sort.dir > 0 ? 'ascending' : 'descending') : null },
      key
        ? h('button', { class: 'th-btn', onClick: () => actions.setSort(key) }, label, s.sort.key === key ? (s.sort.dir > 0 ? ' ↑' : ' ↓') : '')
        : label,
    );

  const tr = (it) => {
    const due = it.nextDue ? daysFrom(it.nextDue) : null;
    const late = it.status !== 'Closed' && due !== null && due < 0;
    const last = it.notes[it.notes.length - 1];
    return h(
      'tr',
      {
        class: `${it.status === 'Closed' ? 'closed' : ''} ${s.drawer?.id === it.id ? 'sel' : ''}`,
        tabindex: '0',
        onClick: () => actions.openItem(it.id),
        onKeydown: (e) => e.key === 'Enter' && actions.openItem(it.id),
      },
      h('td', { class: 'c-title' }, h('span', { class: 'title' }, it.title), h('span', { class: 'cat' }, it.category)),
      h('td', {}, h('span', { class: `st st-${slug(it.status)}` }, it.status)),
      h('td', {}, it.owner),
      h('td', {}, h('span', { class: `pr pr-${slug(it.priority)}` }, it.priority)),
      h('td', { class: 'muted' }, relDay(it.lastTouch)),
      h(
        'td',
        { class: 'c-next' },
        h('span', {}, it.nextStep || '—'),
        it.nextDue && it.status !== 'Closed' ? h('span', { class: `due ${late ? 'late' : ''}` }, relDay(it.nextDue)) : null,
      ),
      h('td', { class: 'c-note muted' }, last ? last.text : '—'),
    );
  };

  const empty =
    all.length === 0
      ? h(
          'div',
          { class: 'empty' },
          h('h3', {}, 'Your list is empty'),
          h('p', {}, 'Add the items your team is juggling. Each one gets an owner, a next step and a date, and DeskGrid tells you which need a call today.'),
          h(
            'div',
            { class: 'btn-row center' },
            h('button', { class: 'btn btn-dark', onClick: actions.openPaste }, 'Paste from a spreadsheet'),
            h('button', { class: 'btn btn-ghost', onClick: actions.openNew }, '+ Add your first item'),
            h('button', { class: 'btn btn-ghost', onClick: actions.addPractice }, 'Try it with 5 practice rows'),
          ),
          h('p', { class: 'muted small' }, 'Practice rows are made up and marked "Practice ·". Remove them in one click when you\'re done.'),
          h(
            'p',
            { class: 'muted small' },
            'Your list stays in this browser. No account needed, and your list is never sent to a server. Have a DeskGrid backup? ',
            h('button', { class: 'link', onClick: actions.openBackup }, 'Import it'),
          ),
        )
      : h('div', { class: 'empty' }, h('p', {}, 'No items match these filters.'), h('button', { class: 'btn btn-ghost', onClick: actions.clearFilters }, 'Clear filters'));

  mount(
    root,
    h(
      'div',
      { class: 'grid-hd' },
      h('h2', { class: 'panel-title' }, 'Master grid'),
      h('span', { class: 'muted' }, `${rows.length} of ${all.length} items`),
    ),
    rows.length
      ? h('div', { class: 'table-wrap' }, h('table', { class: 'grid' }, h('thead', {}, h('tr', {}, COLS.map(th))), h('tbody', {}, rows.map(tr))))
      : empty,
  );
}
