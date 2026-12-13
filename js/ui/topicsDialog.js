// Topics window: every topic in play, the three starter packs (Bundle), and custom topics
// (either unlock). Locked parts are shown as a preview, so buyers see what they'd get.
import { h } from './dom.js';
import { actions, allows } from '../core/store.js';
import { TOPICS } from '../data/topics.js';
import { TOPIC_PACKS } from '../data/packs.js';

let form = { name: '', keywords: '', checklist: '', standardNote: '', watchOuts: '', error: '' };

export function topicsDialog(s, rerender) {
  const packsOn = allows('packs', s);
  const customOn = allows('customTopics', s);
  const pick = (id) => {
    actions.setFilter('topic', id);
    actions.closeModal();
  };
  const topicBtn = (t, enabled) =>
    h('button', { class: 'pill-btn', disabled: !enabled, title: enabled ? 'Show this topic' : 'Locked', onClick: () => enabled && pick(t.id) }, t.name);
  const field = (key, label, props = {}) => {
    const el = h(props.rows ? 'textarea' : 'input', { ...props, 'aria-label': label, onInput: (e) => (form[key] = e.target.value) });
    el.value = form[key];
    return h('label', { class: 'fld' }, label, el);
  };
  const save = (e) => {
    e.preventDefault();
    const r = actions.addCustomTopic(form);
    if (r.ok) form = { name: '', keywords: '', checklist: '', standardNote: '', watchOuts: '', error: '' };
    else {
      form.error = r.error;
      rerender();
    }
  };

  return h(
    'div',
    { class: 'modal modal-wide', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'topics-title' },
    h('button', { class: 'x', 'aria-label': 'Close', onClick: actions.closeModal }, '×'),
    h('span', { class: 'kicker' }, 'Topic / Keyword Triggers'),
    h('h2', { id: 'topics-title' }, 'Topics'),
    h('p', { class: 'muted small' }, 'A topic is a checklist, a standard note and watch-outs that appear when an item mentions its keywords.'),

    h('h3', { class: 'mh' }, 'Starter topics ', h('span', { class: 'pill pill-ok' }, 'Free')),
    h('div', { class: 'pills' }, TOPICS.map((t) => topicBtn(t, true))),

    h('h3', { class: 'mh' }, 'Starter topic packs ', packsOn ? h('span', { class: 'pill pill-ok' }, 'Included') : h('span', { class: 'test-badge' }, 'Crew + Topic Pack Bundle')),
    TOPIC_PACKS.map((p) => h('div', { class: 'pack' }, h('strong', {}, p.name), h('div', { class: 'pills' }, p.topics.map((t) => topicBtn(t, packsOn))))),
    packsOn ? null : h('button', { class: 'link', onClick: () => actions.openUnlock('packs') }, 'Get the packs with the $44 Bundle →'),

    h('h3', { class: 'mh' }, 'Custom topics ', customOn ? h('span', { class: 'pill pill-ok' }, 'Included') : h('span', { class: 'test-badge' }, 'Either unlock')),
    customOn && s.customTopics.length
      ? h(
          'ul',
          { class: 'custom-list' },
          s.customTopics.map((t) =>
            h('li', {}, h('button', { class: 'link', onClick: () => pick(t.id) }, t.name), h('span', { class: 'muted small' }, ` · ${t.keywords.join(', ')}`), h('button', { class: 'btn btn-small', onClick: () => actions.removeCustomTopic(t.id) }, 'Remove')),
          ),
        )
      : null,
    customOn
      ? h(
          'form',
          { class: 'topic-form', onSubmit: save },
          field('name', 'Topic name', { placeholder: 'e.g. Final walkthrough', maxlength: '60' }),
          field('keywords', 'Keywords (comma-separated)', { placeholder: 'walkthrough, punch list, final' }),
          field('checklist', 'Checklist (one step per line)', { rows: '3' }),
          field('standardNote', 'Standard note', { placeholder: 'What gets logged when it is done' }),
          field('watchOuts', 'Watch-outs (one per line, optional)', { rows: '2' }),
          form.error ? h('p', { class: 'modal-msg', role: 'alert' }, form.error) : null,
          h('div', { class: 'btn-row' }, h('button', { class: 'btn btn-dark', type: 'submit' }, 'Add topic')),
        )
      : h('p', { class: 'muted small' }, 'Write your own topics with the $24 Operator Unlock or the $44 Bundle. ', h('button', { class: 'link', onClick: () => actions.openUnlock('topics') }, 'See the unlocks →')),
  );
}
