// Single state store. UI modules read with getState(), change it only through `actions`,
// and re-render on subscribe(). "My Active View" is saved to localStorage; the sample view is
// rebuilt on every load, so sample edits reset.
import { sampleItems, SAMPLE_TARGET, makeId, practiceItems, isPractice } from '../data/sample.js';
import { isoDate, addDays, shortDate } from './dates.js';
import { CONFIG } from '../config.js';
import { sanitizeItem, activeCount } from './backup.js';
import { activeTopics as topicsFor, makeCustomTopic, sanitizeCustomTopics } from './topics.js';
import { licenseAllows, planById } from '../data/plans.js';

const KEY = 'deskgrid.v1';
// Storage may be missing or throw (Node tests, sandboxed frames, private mode):
// fall back to memory so the app still runs, just without saving.
const memory = new Map();
const storage = {
  getItem(k) {
    try {
      return globalThis.localStorage.getItem(k);
    } catch {
      return memory.get(k) ?? null;
    }
  },
  setItem(k, v) {
    try {
      globalThis.localStorage.setItem(k, v);
      return true;
    } catch {
      memory.set(k, v);
      return false;
    }
  },
};

function load() {
  try {
    return JSON.parse(storage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

const saved = load();

// Prototype demo keys (DEMO-...) no longer unlock now that checkout is live; those browsers go
// back to Free. Nothing is deleted: items past the free limit stay, only adding more is gated.
function savedLicense(l) {
  if (!l?.unlocked || /^DEMO-/i.test(l.key || '')) return { unlocked: false, key: '', plan: null };
  return { unlocked: true, key: l.key || '', plan: planById(l.plan) ? l.plan : 'operator' };
}
// Saved data is re-checked on load, so a damaged or hand-edited entry can't break the app.
const savedMine = Array.isArray(saved.mine?.items)
  ? saved.mine.items.map((it) => sanitizeItem(it, saved.me || 'Me', isoDate(new Date()))).filter(Boolean)
  : [];

let state = {
  view: saved.view || 'sample', // 'sample' | 'mine'
  me: saved.me || 'Me',
  workspaces: {
    sample: { items: sampleItems(), target: SAMPLE_TARGET },
    mine: { items: savedMine, target: Number.isInteger(saved.mine?.target) && saved.mine.target > 0 ? saved.mine.target : 5 },
  },
  filters: { q: '', status: '', owner: '', priority: '', category: '', topic: '' },
  sort: { key: 'nextDue', dir: 1 },
  drawer: null, // null | { mode: 'edit', id } | { mode: 'new' }
  modal: null, // null | 'unlock' | 'backup' | 'topics'
  modalReason: null, // unlock window: 'limit' | 'topics' | 'packs' | 'paste' | 'manual'; backup window: 'paste' focuses the paste box
  license: savedLicense(saved.license),
  customTopics: sanitizeCustomTopics(saved.customTopics),
  toast: null,
  saveWarned: false,
};

const subs = new Set();
export const getState = () => state;
export const subscribe = (fn) => (subs.add(fn), () => subs.delete(fn));

function persist() {
  const ok = storage.setItem(
    KEY,
    JSON.stringify({ view: state.view, me: state.me, mine: state.workspaces.mine, license: state.license, customTopics: state.customTopics }),
  );
  // Storage blocked or full: keep working in memory, and say so once.
  if (!ok && !state.saveWarned && typeof window !== 'undefined') {
    state = { ...state, saveWarned: true, toast: "This browser isn't saving. Export a backup before you close the tab." };
  }
}

function set(patch) {
  state = { ...state, ...patch };
  persist();
  subs.forEach((fn) => fn(state));
}

export const ws = (s = state) => s.workspaces[s.view];
export const items = (s = state) => ws(s).items;
export const owners = (s = state) =>
  s.view === 'sample' ? [...new Set(items(s).map((i) => i.owner))].sort() : [...new Set([s.me, ...items(s).map((i) => i.owner)])];

/** Free-tier usage for My Active View. `nearing` starts 3 items before the limit. */
export function freeUsage(s = state, limit = CONFIG.freeActiveLimit) {
  const all = s.workspaces.mine.items;
  const used = activeCount(all);
  const unlocked = licenseAllows(s.license, 'unlimited');
  return {
    used,
    closed: all.length - used, // closed items never count toward the limit
    limit,
    left: Math.max(0, limit - used),
    unlocked,
    reached: !unlocked && used >= limit,
    nearing: !unlocked && used >= limit - 3 && used < limit,
  };
}

/** Topics in play now: starter, plus packs and custom topics if the license includes them. */
/** Free-plan room for pasted rows: { show, left, adding, fits, line }. Shown only when not unlocked. */
export function pasteRoom(u, adding) {
  const fits = u.unlocked || u.used + adding <= u.limit; // same rule as actions.appendItems
  if (u.unlocked) return { show: false, left: Infinity, adding, fits, line: '' };
  const slots = `${u.left} free active slot${u.left === 1 ? '' : 's'} left (of ${u.limit})`;
  const line = fits
    ? `${slots}. These rows add ${adding} active.`
    : `${slots}, but these rows add ${adding} active. Paste fewer rows, close finished items first, or unlock for unlimited.`;
  return { show: true, left: u.left, adding, fits, line };
}

/**
 * Pure: the rows of a paste that fit in `left` free active slots, in sheet order. Closed rows never
 * count, so they always come along. Used for "Add the N that fit" when a paste is over the limit.
 */
export function fitRows(list, left) {
  let room = Math.max(0, left | 0);
  return list.filter((it) => {
    if (it.status === 'Closed') return true;
    if (room <= 0) return false;
    room -= 1;
    return true;
  });
}

/** Practice rows still in My Active View (made-up rows whose title still starts with "Practice · "). */
export const practiceCount = (s = state) => s.workspaces.mine.items.filter(isPractice).length;

export const activeTopics = (s = state) => topicsFor(s.license, s.customTopics);
export const allows = (feature, s = state) => licenseAllows(s.license, feature);

export function freeLimitReached(s = state) {
  return s.view === 'mine' && freeUsage(s).reached;
}

const limitHit = () => set({ modal: 'unlock', modalReason: 'limit' });

function updateItems(fn) {
  const w = ws();
  set({ workspaces: { ...state.workspaces, [state.view]: { ...w, items: fn(w.items) } } });
}

function patchItem(id, fn) {
  updateItems((list) => list.map((it) => (it.id === id ? fn(it) : it)));
}

const today = () => isoDate(new Date());

/** Due-date nudge choices shown next to Quick log (days from today). */
export const DUE_NUDGES = [2, 3];

/** Pure: the item with its next check-in moved to `days` from today. Not a touchpoint: notes and clocks stay. */
export function withDueNudge(item, days, now = new Date()) {
  if (!Number.isInteger(days) || days < 1 || days > 30) return item;
  return { ...item, nextDue: isoDate(addDays(now, days)) };
}

/** Quick log buttons (drawer + queue). The text goes into the item's note history. */
export const QUICK_LOGS = { voicemail: 'Left voicemail', followup: 'Sent a follow-up' };

export const actions = {
  setView(view) {
    // A fresh view starts unfiltered, so nothing just added is hidden by an old search.
    set({ view, drawer: null, filters: { q: '', status: '', owner: '', priority: '', category: '', topic: '' } });
  },
  setFilter(key, value) {
    set({ filters: { ...state.filters, [key]: value } });
  },
  clearFilters() {
    set({ filters: { q: '', status: '', owner: '', priority: '', category: '', topic: '' } });
  },
  setSort(key) {
    const dir = state.sort.key === key ? -state.sort.dir : 1;
    set({ sort: { key, dir } });
  },
  setTarget(n) {
    const w = ws();
    set({ workspaces: { ...state.workspaces, [state.view]: { ...w, target: Math.max(1, n | 0) } } });
  },
  openItem(id) {
    set({ drawer: { mode: 'edit', id } });
  },
  openNew() {
    if (freeLimitReached()) return limitHit();
    set({ drawer: { mode: 'new' } });
  },
  closeDrawer() {
    set({ drawer: null });
  },
  addItem(data) {
    if (freeLimitReached()) return limitHit();
    const now = today();
    const item = {
      id: makeId(),
      title: data.title.trim(),
      category: data.category,
      status: data.status || 'New',
      owner: data.owner || state.me,
      priority: data.priority || 'Medium',
      lastTouch: now,
      nextStep: (data.nextStep || '').trim(),
      nextDue: data.nextDue || null,
      waitingSince: data.status === 'Waiting on reply' ? now : null,
      closedAt: data.status === 'Closed' ? now : null,
      createdAt: now,
      notes: data.note ? [{ at: now, by: data.owner || state.me, text: data.note.trim() }] : [],
      checks: {},
    };
    updateItems((list) => [item, ...list]);
    set({ drawer: { mode: 'edit', id: item.id }, toast: 'Item added' });
    return item;
  },
  setStatus(id, status) {
    const cur = items().find((i) => i.id === id);
    // Reopening a closed item counts against the free limit like adding one.
    if (cur?.status === 'Closed' && status !== 'Closed' && freeLimitReached()) return limitHit();
    const now = today();
    patchItem(id, (it) => ({
      ...it,
      status,
      lastTouch: now,
      waitingSince: status === 'Waiting on reply' ? it.waitingSince || now : null,
      closedAt: status === 'Closed' ? now : null,
      notes: [...it.notes, { at: now, by: it.owner, text: `Status → ${status}` }],
    }));
  },
  updateField(id, field, value) {
    patchItem(id, (it) => ({ ...it, [field]: field === 'nextDue' ? value || null : value }));
  },
  addNote(id, text) {
    if (!text.trim()) return;
    const now = today();
    // Logging a note is a touchpoint: it updates last touch, and a follow-up on an item that
    // is waiting on a reply restarts the waiting clock, so it leaves the "waiting 3+ days" queue.
    patchItem(id, (it) => ({
      ...it,
      lastTouch: now,
      waitingSince: it.status === 'Waiting on reply' ? now : it.waitingSince,
      notes: [...it.notes, { at: now, by: it.owner, text: text.trim() }],
    }));
    set({ toast: 'Note logged' });
  },
  /**
   * One-click call log for the daily calls: 'voicemail' or 'followup'. Same as logging a note:
   * it is a touchpoint (last touch = today) and restarts the waiting clock on a waiting item.
   */
  nudgeDue(id, days) {
    const it = items().find((i) => i.id === id);
    if (!it || withDueNudge(it, days) === it) return false;
    const next = withDueNudge(it, days);
    patchItem(id, () => next);
    set({ toast: `Next check-in: ${shortDate(next.nextDue)}` });
    return true;
  },
  quickLog(id, kind) {
    const text = QUICK_LOGS[kind];
    if (!text || !items().some((i) => i.id === id)) return false;
    actions.addNote(id, text);
    set({ toast: `Logged: ${text}` });
    return true;
  },
  toggleCheck(id, topicId, idx) {
    patchItem(id, (it) => {
      const cur = [...(it.checks?.[topicId] || [])];
      cur[idx] = !cur[idx];
      return { ...it, checks: { ...it.checks, [topicId]: cur } };
    });
  },
  openUnlock(reason = 'manual') {
    set({ modal: 'unlock', modalReason: reason });
  },
  openTopics() {
    set({ modal: 'topics', modalReason: null });
  },
  /** Returns { ok, error? }. Needs a license with custom topics; otherwise opens the unlock window. */
  addCustomTopic(input) {
    if (!allows('customTopics')) {
      set({ modal: 'unlock', modalReason: 'topics' });
      return { ok: false, error: 'Custom topics come with either unlock.' };
    }
    const r = makeCustomTopic(input, state.customTopics);
    if (r.ok) set({ customTopics: [...state.customTopics, r.topic], toast: `Topic "${r.topic.name}" added` });
    return r;
  },
  removeCustomTopic(id) {
    set({
      customTopics: state.customTopics.filter((t) => t.id !== id),
      filters: state.filters.topic === id ? { ...state.filters, topic: '' } : state.filters,
    });
  },
  openBackup() {
    set({ modal: 'backup', modalReason: null });
  },
  /** The backup window with the cursor in "Paste from a spreadsheet". */
  openPaste() {
    set({ modal: 'backup', modalReason: 'paste' });
  },
  /** Add five made-up practice rows to My Active View so the queue shows how it works. */
  addPractice() {
    const list = practiceItems(new Date(), state.me);
    const r = actions.appendItems(list);
    if (r.ok) set({ toast: `Added ${list.length} practice rows. Rename one to keep it.` });
    return r;
  },
  /** Delete only the practice rows (titles still starting with "Practice · "). */
  removePractice() {
    const mine = state.workspaces.mine;
    const n = mine.items.filter(isPractice).length;
    if (!n) return 0;
    set({
      drawer: state.drawer && mine.items.some((i) => i.id === state.drawer.id && isPractice(i)) ? null : state.drawer,
      workspaces: { ...state.workspaces, mine: { ...mine, items: mine.items.filter((i) => !isPractice(i)) } },
      toast: `Removed ${n} practice row${n === 1 ? '' : 's'}`,
    });
    return n;
  },
  closeModal() {
    set({ modal: null, modalReason: null });
  },
  /**
   * Replace My Active View with imported items (from parseImport).
   * Returns { ok, error? }. The free limit applies to imports too.
   */
  importItems({ items: list, target, customTopics }) {
    const used = activeCount(list);
    if (!allows('unlimited') && used > CONFIG.freeActiveLimit) {
      return {
        ok: false,
        error: `This backup has ${used} active items. The free version holds ${CONFIG.freeActiveLimit}. Unlock to import it all, or close some items in the file first.`,
      };
    }
    const mine = state.workspaces.mine;
    set({
      view: 'mine',
      drawer: null,
      modal: null,
      filters: { q: '', status: '', owner: '', priority: '', category: '', topic: '' },
      workspaces: { ...state.workspaces, mine: { items: list, target: target || mine.target } },
      // Custom topics in a backup come back only where the license includes them.
      ...(customTopics?.length && allows('customTopics') ? { customTopics: sanitizeCustomTopics(customTopics) } : {}),
      toast: `Imported ${list.length} item${list.length === 1 ? '' : 's'}`,
    });
    return { ok: true };
  },
  /**
   * Add rows pasted from a spreadsheet (from parseSheet) to My Active View, keeping what is there.
   * Returns { ok, error? }. The free limit counts the list after adding.
   */
  appendItems(list) {
    const mine = state.workspaces.mine;
    const have = activeCount(mine.items);
    const adding = activeCount(list);
    if (!allows('unlimited') && have + adding > CONFIG.freeActiveLimit) {
      return {
        ok: false,
        error: `That would make ${have + adding} active items; the free version holds ${CONFIG.freeActiveLimit} (you have ${have}, these rows add ${adding}). Paste fewer rows, close finished items first, or unlock for unlimited.`,
      };
    }
    const ids = new Set(mine.items.map((i) => i.id));
    const fresh = list.map((it) => (ids.has(it.id) ? { ...it, id: makeId() } : it));
    set({
      view: 'mine',
      drawer: null,
      modal: null,
      filters: { q: '', status: '', owner: '', priority: '', category: '', topic: '' },
      workspaces: { ...state.workspaces, mine: { ...mine, items: [...fresh, ...mine.items] } },
      toast: `Added ${fresh.length} item${fresh.length === 1 ? '' : 's'} from your sheet`,
    });
    return { ok: true };
  },
  setLicense(license) {
    const plan = planById(license.plan) ? license.plan : license.unlocked ? 'operator' : null;
    set({ license: { ...license, plan }, modal: null, toast: license.unlocked ? `Unlocked: ${planById(plan).name}` : null });
  },
  toast(msg) {
    set({ toast: msg });
  },
  clearToast() {
    set({ toast: null });
  },
};
