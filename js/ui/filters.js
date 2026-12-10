// Smart search + drop-down filters + the Topic / Keyword Trigger card.
import { h, mount, select } from './dom.js';
import { actions, owners, activeTopics } from '../core/store.js';
import { STATUSES, PRIORITIES, CATEGORIES } from '../data/sample.js';
import { matchTopics, topicById, topicAsText } from '../core/triggers.js';
import { copyText } from './clipboard.js';

let searchEl = null;

export function renderFilters(s, root) {
  if (!searchEl) {
    searchEl = h('input', {
      type: 'search',
      class: 'search',
      placeholder: 'Search items, notes, people… try "gate code" or "invoice"',
      'aria-label': 'Search',
      onInput: (e) => actions.setFilter('q', e.target.value),
    });
  }
  if (searchEl.value !== s.filters.q) searchEl.value = s.filters.q;

  const f = s.filters;
  const any = Object.values(f).some(Boolean);
  mount(
    root,
    h('div', { class: 'search-wrap' }, h('span', { class: 'search-ico', 'aria-hidden': 'true' }, '⌕'), searchEl),
    select('status', STATUSES, f.status, (v) => actions.setFilter('status', v), { all: 'All statuses', label: 'Status' }),
    select('owner', owners(s), f.owner, (v) => actions.setFilter('owner', v), { all: 'All owners', label: 'Owner' }),
    select('priority', PRIORITIES, f.priority, (v) => actions.setFilter('priority', v), { all: 'Any priority', label: 'Priority' }),
    select('category', CATEGORIES, f.category, (v) => actions.setFilter('category', v), { all: 'All categories', label: 'Category' }),
    select('topic', activeTopics(s).map((t) => [t.id, t.name]), f.topic, (v) => actions.setFilter('topic', v), { all: 'Topic trigger…', label: 'Topic / Keyword Trigger' }),
    any ? h('button', { class: 'btn btn-ghost', onClick: actions.clearFilters }, 'Clear') : null,
    h('button', { class: 'btn btn-ghost', onClick: actions.openTopics }, 'Topics'),
    h('button', { class: 'btn btn-dark', onClick: actions.openNew }, '+ Add item'),
  );
}

/** Quick-try pills, then topic cards: the picked topic first, then any topic mentioned in search. */
export function renderTriggers(s, root) {
  const pills = h(
    'div',
    { class: 'pills', role: 'group', 'aria-label': 'Try a topic' },
    h('span', { class: 'pills-l' }, 'Try a topic:'),
    activeTopics(s).map((t) => {
      const on = s.filters.topic === t.id;
      return h('button', { class: `pill-btn ${on ? 'on' : ''}`, 'aria-pressed': String(on), onClick: () => actions.setFilter('topic', on ? '' : t.id) }, t.name);
    }),
  );
  const topics = activeTopics(s);
  const pickedTopic = s.filters.topic ? topicById(s.filters.topic, topics) : null;
  const picked = pickedTopic ? [{ topic: pickedTopic, hits: [], picked: true }] : [];
  const mentioned = matchTopics(s.filters.q, topics).filter((m) => m.topic.id !== s.filters.topic);
  const cards = [...picked, ...mentioned];
  mount(
    root,
    pills,
    cards.length
      ? cards.map((m) => topicCard(m))
      : h('p', { class: 'trigger-hint' }, 'Click a topic above, or mention one in search ("gate code", "invoice", "reschedule"), to see its checklist, standard note and watch-outs, and to filter the grid to matching items.'),
  );
}

async function copy(text, what) {
  const ok = await copyText(text);
  actions.toast(ok ? `${what} copied` : "Couldn't copy here. Select the text and copy it instead.");
}

const copyBtn = (label, text, what) => h('button', { class: 'btn btn-small', type: 'button', onClick: () => copy(text, what) }, label);

export function topicCard({ topic, hits, picked }, { onInsertNote, item, onToggle } = {}) {
  const checks = item?.checks?.[topic.id] || [];
  return h(
    'section',
    { class: 'topic', 'aria-label': `Topic: ${topic.name}` },
    h(
      'header',
      { class: 'topic-hd' },
      h('span', { class: 'topic-kicker' }, picked ? 'Topic picked' : 'Topic detected'),
      h('h3', {}, topic.name),
      hits?.length ? h('span', { class: 'topic-hits' }, `matched: ${hits.join(', ')}`) : null,
      h('span', { class: 'topic-copy' }, copyBtn('Copy all', topicAsText(topic), 'Topic')),
    ),
    h(
      'div',
      { class: 'topic-cols' },
      h(
        'div',
        {},
        h('h4', {}, 'Checklist'),
        h(
          'ul',
          { class: 'checks' },
          topic.checklist.map((c, i) =>
            h(
              'li',
              {},
              item
                ? h('label', {}, h('input', { type: 'checkbox', checked: !!checks[i], onChange: () => onToggle(topic.id, i) }), ' ', c)
                : c,
            ),
          ),
        ),
        copyBtn('Copy checklist', topicAsText(topic, 'checklist'), 'Checklist'),
      ),
      h(
        'div',
        {},
        h('h4', {}, 'Standard note'),
        h('p', { class: 'std-note' }, topic.standardNote),
        h(
          'div',
          { class: 'btn-row' },
          onInsertNote ? h('button', { class: 'btn btn-small', type: 'button', onClick: () => onInsertNote(topic.standardNote) }, 'Use this note') : null,
          copyBtn('Copy note', topicAsText(topic, 'note'), 'Note'),
        ),
      ),
      h('div', {}, h('h4', {}, 'Watch-outs'), h('ul', { class: 'watch' }, topic.watchOuts.map((w) => h('li', {}, w)))),
    ),
  );
}
