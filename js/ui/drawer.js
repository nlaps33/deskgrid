// Detail drawer: quick status change, owner/priority, next step, note log, topic checklists,
// and the add-item form. Everything happens without leaving the screen.
import { h, mount, select, slug } from './dom.js';
import { actions, items, owners, activeTopics, QUICK_LOGS, DUE_NUDGES } from '../core/store.js';
import { STATUSES, PRIORITIES, CATEGORIES } from '../data/sample.js';
import { matchTopics, itemText } from '../core/triggers.js';
import { relDay, shortDate } from '../core/dates.js';
import { topicCard } from './filters.js';

let draft = { id: null, text: '' }; // unsent note text survives re-renders

export function renderDrawer(s, root) {
  root.classList.toggle('open', !!s.drawer);
  document.body.classList.toggle('drawer-open', !!s.drawer);
  if (!s.drawer) return mount(root);
  if (s.drawer.mode === 'new') return mount(root, newForm(s));
  const it = items(s).find((i) => i.id === s.drawer.id);
  if (!it) return mount(root);

  const hadFocus = document.activeElement?.id === 'note-box';
  if (draft.id !== it.id) draft = { id: it.id, text: '' };

  const noteBox = h('textarea', {
    id: 'note-box',
    rows: '3',
    placeholder: 'Log a call, reply or visit… (counts as a touchpoint)',
    onInput: (e) => (draft.text = e.target.value),
  });
  noteBox.value = draft.text;
  const logNote = () => {
    const text = draft.text;
    draft.text = ''; // clear first: addNote re-renders the drawer, and the box should come back empty
    actions.addNote(it.id, text);
  };

  const topics = matchTopics(itemText(it), activeTopics(s));

  mount(
    root,
    h(
      'div',
      { class: 'dr-hd' },
      h('div', {}, h('span', { class: 'dr-kicker' }, `${it.category} · ${it.owner}`), h('h2', {}, it.title)),
      h('button', { class: 'x', 'aria-label': 'Close', onClick: actions.closeDrawer }, '×'),
    ),
    h(
      'div',
      { class: 'dr-body' },
      h('h4', {}, 'Quick log'),
      h(
        'div',
        { class: 'quick', role: 'group', 'aria-label': 'Quick log' },
        Object.entries(QUICK_LOGS).map(([kind, text]) =>
          h('button', { class: 'btn btn-small', title: 'Logs a touchpoint; restarts the waiting clock', onClick: () => actions.quickLog(it.id, kind) }, text),
        ),
      ),
      h(
        'div',
        { class: 'quick nudge', role: 'group', 'aria-label': 'Check back in' },
        h('span', { class: 'muted small' }, 'Check back in'),
        DUE_NUDGES.map((d) =>
          h('button', { class: 'btn btn-small btn-ghost', title: `Sets the next check-in to ${d} days from today`, onClick: () => actions.nudgeDue(it.id, d) }, `+${d} days`),
        ),
      ),
      h('h4', {}, 'Status'),
      h(
        'div',
        { class: 'quick', role: 'group', 'aria-label': 'Quick status' },
        STATUSES.map((st) =>
          h('button', { class: `chip st-${slug(st)} ${it.status === st ? 'on' : ''}`, 'aria-pressed': String(it.status === st), onClick: () => it.status !== st && actions.setStatus(it.id, st) }, st),
        ),
      ),
      h(
        'div',
        { class: 'row2' },
        h('label', {}, 'Owner', select('owner', owners(s), it.owner, (v) => actions.updateField(it.id, 'owner', v))),
        h('label', {}, 'Priority', select('priority', PRIORITIES, it.priority, (v) => actions.updateField(it.id, 'priority', v))),
      ),
      h(
        'div',
        { class: 'row2 wide' },
        h('label', {}, 'Next step', h('input', { type: 'text', value: it.nextStep, onChange: (e) => actions.updateField(it.id, 'nextStep', e.target.value) })),
        h('label', {}, 'Due', h('input', { type: 'date', value: it.nextDue || '', onChange: (e) => actions.updateField(it.id, 'nextDue', e.target.value) })),
      ),
      h('p', { class: 'muted small' }, `Last touch ${relDay(it.lastTouch)}${it.waitingSince ? ` · waiting since ${shortDate(it.waitingSince)}` : ''}`),
      h('h4', {}, 'Log a note'),
      noteBox,
      h('div', { class: 'note-actions' }, h('button', { class: 'btn btn-dark', onClick: logNote }, 'Log note')),
      topics.length ? h('h4', {}, 'Topic triggers for this item') : null,
      topics.map((m) =>
        topicCard(m, {
          item: it,
          onToggle: (topicId, i) => actions.toggleCheck(it.id, topicId, i),
          onInsertNote: (text) => {
            draft.text = draft.text ? `${draft.text} ${text}` : text;
            renderDrawer(s, root);
            document.getElementById('note-box')?.focus();
          },
        }),
      ),
      h('h4', {}, 'History'),
      h(
        'ol',
        { class: 'log' },
        [...it.notes].reverse().map((n) => h('li', {}, h('span', { class: 'log-when' }, `${shortDate(n.at)} · ${n.by}`), h('span', {}, n.text))),
      ),
    ),
  );
  if (hadFocus) document.getElementById('note-box')?.focus();
}

function newForm(s) {
  const submit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    if (!data.title?.trim()) return;
    actions.addItem(data);
  };
  return h(
    'form',
    { class: 'new-form', onSubmit: submit },
    h(
      'div',
      { class: 'dr-hd' },
      h('div', {}, h('span', { class: 'dr-kicker' }, s.view === 'sample' ? 'Add to sample (resets on reload)' : 'Add to My Active View'), h('h2', {}, 'New item')),
      h('button', { type: 'button', class: 'x', 'aria-label': 'Close', onClick: actions.closeDrawer }, '×'),
    ),
    h(
      'div',
      { class: 'dr-body' },
      h('label', {}, 'What is it?', h('input', { name: 'title', required: true, autofocus: true, placeholder: 'e.g. Confirm pickup for rental trailer' })),
      h(
        'div',
        { class: 'row2' },
        h('label', {}, 'Category', select('category', CATEGORIES, CATEGORIES[0], () => {})),
        h('label', {}, 'Status', select('status', STATUSES.filter((x) => x !== 'Closed'), 'New', () => {})),
      ),
      h(
        'div',
        { class: 'row2' },
        h('label', {}, 'Owner', select('owner', owners(s), s.view === 'sample' ? owners(s)[0] : s.me, () => {})),
        h('label', {}, 'Priority', select('priority', PRIORITIES, 'Medium', () => {})),
      ),
      h(
        'div',
        { class: 'row2 wide' },
        h('label', {}, 'Next step', h('input', { name: 'nextStep', placeholder: 'The very next action' })),
        h('label', {}, 'Due', h('input', { name: 'nextDue', type: 'date' })),
      ),
      h('label', {}, 'First note (optional)', h('textarea', { name: 'note', rows: '3' })),
      h('div', { class: 'note-actions' }, h('button', { class: 'btn btn-dark', type: 'submit' }, 'Add item')),
    ),
  );
}
