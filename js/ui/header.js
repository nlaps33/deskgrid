// Header (trust line + view toggle + unlock), sample banner, and the status & pace bar.
import { h, mount } from './dom.js';
import { actions, items, ws, freeUsage, practiceCount } from '../core/store.js';
import { metrics } from '../core/selectors.js';
import { SAMPLE_TEAM } from '../data/sample.js';
import { planById } from '../data/plans.js';

const disc = () => h('span', { class: 'note-disc' }, ' · Workflow aid only — not legal, survey, engineering or professional advice.');

export function renderHeader(s, root) {
  const tab = (view, label) =>
    h('button', { class: `seg ${s.view === view ? 'on' : ''}`, 'aria-pressed': String(s.view === view), onClick: () => actions.setView(view) }, label);

  mount(
    root,
    h(
      'div',
      { class: 'hdr-in' },
      h('a', { class: 'brand', href: 'index.html', title: 'DeskGrid home' }, h('span', { class: 'mark', 'aria-hidden': 'true' }, '▦'), h('span', { class: 'word' }, 'DeskGrid')),
      h('p', { class: 'trust' }, h('strong', {}, 'Every open item, owner and next step on one screen.'), ' Runs in your browser · no account · your notes stay on this device.'),
      h('div', { class: 'seg-wrap', role: 'group', 'aria-label': 'View' }, tab('sample', 'Sample Team View'), tab('mine', 'My Active View')),
      s.license.unlocked
        ? h('span', { class: 'pill pill-ok' }, `Unlocked · ${planById(s.license.plan)?.name || 'Operator Unlock'}`)
        : h('button', { class: 'btn btn-lime', onClick: () => actions.openUnlock('manual') }, 'Unlock DeskGrid'),
    ),
  );
}

export function renderBanner(s, root) {
  if (s.view === 'sample') {
    mount(
      root,
      h(
        'div',
        { class: 'banner banner-sample' },
        h('strong', {}, 'Sample mode. '),
        `You're looking at ${SAMPLE_TEAM}. Every name and item is made up, and changes reset when you reload. `,
        h('button', { class: 'link', onClick: () => actions.setView('mine') }, 'Start your own list →'),
        disc(),
      ),
    );
  } else {
    const u = freeUsage(s);
    mount(
      root,
      h(
        'div',
        { class: `banner banner-mine ${u.reached ? 'full' : u.nearing ? 'near' : ''}` },
        h(
          'div',
          { class: 'banner-row' },
          h(
            'span',
            {},
            h('strong', {}, 'My Active View. '),
            'Runs in this browser only: no account, no server sync yet. ',
            u.unlocked ? 'Unlocked: unlimited items.' : '',
          ),
          u.unlocked
            ? null
            : h(
                'span',
                { class: 'usage', title: 'Closed items do not count' },
                h('span', { class: 'usage-bar', 'aria-hidden': 'true' }, h('span', { style: `width:${Math.min(100, (u.used / u.limit) * 100)}%` })),
                u.reached
                  ? `${u.used} of ${u.limit} free items used · limit reached · close finished items to free a slot`
                  : `${u.used} of ${u.limit} free items used${u.closed ? ` · ${u.closed} closed don't count` : ''}`,
                u.reached || u.nearing ? h('button', { class: 'link', onClick: () => actions.openUnlock('manual') }, 'Unlock') : null,
              ),
          h('button', { class: 'btn btn-small', onClick: actions.openBackup }, 'Export / Import'),
        ),
        practiceCount(s)
          ? h(
              'p',
              { class: 'practice-line' },
              `${practiceCount(s)} practice row${practiceCount(s) === 1 ? '' : 's'} (made up). Rename a row to keep it. `,
              h('button', { class: 'link', onClick: actions.removePractice }, 'Remove practice rows'),
            )
          : null,
        disc(),
      ),
    );
  }
}

export function renderPace(s, root) {
  const m = metrics(items(s), ws(s).target);
  const stat = (label, value, cls = '', hint = '') =>
    h('div', { class: `stat ${cls}` }, h('span', { class: 'stat-v' }, String(value)), h('span', { class: 'stat-l' }, label), hint ? h('span', { class: 'stat-h' }, hint) : null);

  const paceText = m.onPace ? 'On pace' : `Behind by ${m.gap}`;
  mount(
    root,
    stat('Active', m.active),
    stat('Needs action', m.needsAction, m.needsAction ? 'warn' : ''),
    stat('Closed this week', m.closedWeek),
    h(
      'div',
      { class: 'pace' },
      h(
        'div',
        { class: 'pace-top' },
        h('span', { class: 'stat-l' }, 'Pace to weekly target'),
        h('span', { class: `pace-tag ${m.onPace ? 'ok' : 'behind'}` }, paceText),
      ),
      h(
        'div',
        { class: 'bar', role: 'img', 'aria-label': `${m.closedWeek} of ${m.target} closed; ${m.expected} expected by today` },
        h('span', { class: 'bar-fill', style: `width:${m.pct}%` }),
        h('span', { class: 'bar-mark', style: `left:${m.expectedPct}%`, title: `Expected by today: ${m.expected}` }),
      ),
      h(
        'div',
        { class: 'pace-foot' },
        `${m.closedWeek} of `,
        h('input', {
          class: 'target',
          type: 'number',
          min: '1',
          value: String(m.target),
          'aria-label': 'Weekly target',
          onChange: (e) => actions.setTarget(Number(e.target.value)),
        }),
        ` closed · ${m.expected} expected by today`,
      ),
    ),
  );
}
