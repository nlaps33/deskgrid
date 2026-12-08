// Needs-attention queue: waiting on reply, overdue check-ins, next actions.
import { h, mount } from './dom.js';
import { actions, items } from '../core/store.js';
import { attention, WAITING_DAYS } from '../core/selectors.js';
import { relDay } from '../core/dates.js';

export function renderAttention(s, root) {
  const q = attention(items(s));
  const group = (title, hint, rows, tag) =>
    h(
      'section',
      { class: 'q-group' },
      h('h3', {}, title, h('span', { class: 'count' }, String(rows.length))),
      h('p', { class: 'q-hint' }, hint),
      rows.length
        ? h(
            'ul',
            { class: 'q-list' },
            rows.map(({ item, days }) =>
              h(
                'li',
                {},
                h(
                  'button',
                  { class: `q-item ${s.drawer?.id === item.id ? 'sel' : ''}`, onClick: () => actions.openItem(item.id) },
                  h('span', { class: 'q-title' }, item.title),
                  h('span', { class: 'q-meta' }, `${item.owner} · ${tag(item, days)}`),
                ),
              ),
            ),
          )
        : h('p', { class: 'q-empty' }, 'Nothing here. Nice.'),
    );

  mount(
    root,
    h('h2', { class: 'panel-title' }, 'Needs attention'),
    group('Waiting on reply', `No answer for ${WAITING_DAYS}+ days`, q.waiting, (_, d) => `waiting ${d} d`),
    group('Overdue check-ins', 'Next step date has passed', q.overdue, (_, d) => `${d} d overdue`),
    group('Next actions', 'Due today or tomorrow', q.next, (it) => (it.nextDue ? `due ${relDay(it.nextDue)}` : 'no date set')),
  );
}
