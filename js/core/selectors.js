// Derived data: filtering, sorting, metrics and the needs-attention queue. Pure functions.
import { daysFrom, parseDate, weekStart, startOfDay } from './dates.js';
import { itemMatchesTopic, itemText } from './triggers.js';

export const WAITING_DAYS = 3; // "waiting on reply" becomes a problem after this many days
const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

export const isActive = (it) => it.status !== 'Closed';

export function filterItems(items, f = {}, topics) {
  const q = (f.q || '').trim().toLowerCase();
  return items.filter((it) => {
    if (f.status && it.status !== f.status) return false;
    if (f.owner && it.owner !== f.owner) return false;
    if (f.priority && it.priority !== f.priority) return false;
    if (f.category && it.category !== f.category) return false;
    if (f.topic && !itemMatchesTopic(it, f.topic, topics)) return false;
    if (q && !`${itemText(it)} ${it.owner} ${it.status}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

const SORTERS = {
  title: (a, b) => a.title.localeCompare(b.title),
  status: (a, b) => a.status.localeCompare(b.status),
  owner: (a, b) => a.owner.localeCompare(b.owner),
  priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
  lastTouch: (a, b) => (a.lastTouch || '').localeCompare(b.lastTouch || ''),
  nextDue: (a, b) => (a.nextDue || '9999').localeCompare(b.nextDue || '9999'),
};

export function sortItems(items, { key = 'nextDue', dir = 1 } = {}) {
  const cmp = SORTERS[key] || SORTERS.nextDue;
  // Closed items always sink to the bottom.
  return [...items].sort((a, b) => (isActive(b) - isActive(a)) || dir * cmp(a, b) || SORTERS.priority(a, b));
}

/** Needs-attention queue, grouped. Each item appears once, in its most urgent group. */
export function attention(items, today = new Date()) {
  const waiting = [];
  const overdue = [];
  const next = [];
  for (const it of items) {
    if (!isActive(it)) continue;
    const due = it.nextDue ? daysFrom(it.nextDue, today) : null;
    const waited = it.waitingSince ? -daysFrom(it.waitingSince, today) : 0;
    if (it.status === 'Waiting on reply' && waited >= WAITING_DAYS) waiting.push({ item: it, days: waited });
    else if (due !== null && due < 0) overdue.push({ item: it, days: -due });
    else if ((due !== null && due <= 1) || (it.status === 'Needs follow-up' && due === null)) next.push({ item: it, days: due });
  }
  waiting.sort((a, b) => b.days - a.days);
  overdue.sort((a, b) => b.days - a.days);
  next.sort((a, b) => (a.days ?? 0) - (b.days ?? 0));
  return { waiting, overdue, next };
}

export function metrics(items, target, today = new Date()) {
  const active = items.filter(isActive).length;
  const q = attention(items, today);
  const needsAction = q.waiting.length + q.overdue.length + q.next.length;
  const wk = weekStart(today);
  const closedWeek = items.filter((it) => it.closedAt && parseDate(it.closedAt) >= wk).length;
  // Pace: expected closures by today, counting Mon–Fri as the working week.
  const dow = (startOfDay(today).getDay() + 6) % 7; // Mon = 0
  const workdaysDone = Math.min(dow + 1, 5);
  const expected = Math.round((target * workdaysDone) / 5);
  return {
    active,
    needsAction,
    closedWeek,
    target,
    expected,
    pct: target ? Math.min(100, Math.round((closedWeek / target) * 100)) : 0,
    expectedPct: target ? Math.min(100, Math.round((expected / target) * 100)) : 0,
    onPace: closedWeek >= expected,
    gap: expected - closedWeek,
  };
}
