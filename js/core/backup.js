// Export / import for My Active View. Pure functions, no DOM.
// v1 has no server and no accounts: a backup file is the only way to move or keep a list.
import { STATUSES, PRIORITIES, CATEGORIES, makeId } from '../data/sample.js';
import { sanitizeCustomTopics } from './topics.js';

export const BACKUP_KIND = 'deskgrid-backup';
export const BACKUP_VERSION = 1;
const MAX_ITEMS = 5000;
const MAX_TEXT = 2000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** JSON backup of one workspace: { kind, version, exportedAt, target, items, customTopics }. */
export function exportJSON({ items, target }, now = new Date(), customTopics = []) {
  return JSON.stringify({ kind: BACKUP_KIND, version: BACKUP_VERSION, exportedAt: now.toISOString(), target, items, customTopics }, null, 2);
}

const CSV_COLS = ['title', 'status', 'owner', 'priority', 'category', 'lastTouch', 'nextStep', 'nextDue', 'waitingSince', 'closedAt', 'latestNote', 'noteCount'];

/** Quote a CSV cell; a leading = + - @ is neutralised so spreadsheets never run it as a formula. */
export function csvCell(v) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV for reading in a spreadsheet. One row per item; notes are summarised (JSON keeps them all). */
export function exportCSV(items) {
  const rows = items.map((it) => {
    const last = it.notes?.[it.notes.length - 1];
    const row = { ...it, latestNote: last ? last.text : '', noteCount: it.notes?.length || 0 };
    return CSV_COLS.map((c) => csvCell(row[c])).join(',');
  });
  return [CSV_COLS.join(','), ...rows].join('\r\n');
}

const str = (v, max = MAX_TEXT) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const date = (v) => (typeof v === 'string' && DATE_RE.test(v) ? v : null);
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);

/** Clean one imported item. Returns null if it has no title. Unknown values fall back to safe defaults. */
export function sanitizeItem(raw, fallbackOwner, today) {
  if (!raw || typeof raw !== 'object') return null;
  const title = str(raw.title, 300);
  if (!title) return null;
  const status = oneOf(raw.status, STATUSES, 'New');
  const owner = str(raw.owner, 80) || fallbackOwner;
  const notes = Array.isArray(raw.notes)
    ? raw.notes
        .filter((n) => n && typeof n.text === 'string' && n.text.trim())
        .slice(0, 500)
        .map((n) => ({ at: date(n.at) || today, by: str(n.by, 80) || owner, text: str(n.text) }))
    : [];
  const checks = {};
  if (raw.checks && typeof raw.checks === 'object') {
    for (const [k, v] of Object.entries(raw.checks)) if (Array.isArray(v)) checks[str(k, 60)] = v.slice(0, 20).map(Boolean);
  }
  return {
    id: str(raw.id, 60) || makeId(),
    title,
    category: oneOf(raw.category, CATEGORIES, CATEGORIES[0]),
    status,
    owner,
    priority: oneOf(raw.priority, PRIORITIES, 'Medium'),
    lastTouch: date(raw.lastTouch) || today,
    nextStep: str(raw.nextStep, 300),
    nextDue: date(raw.nextDue),
    waitingSince: status === 'Waiting on reply' ? date(raw.waitingSince) || today : null,
    closedAt: status === 'Closed' ? date(raw.closedAt) || today : null,
    createdAt: date(raw.createdAt) || today,
    notes,
    checks,
  };
}

/**
 * Parse a JSON backup (or a bare array of items).
 * Returns { ok: true, items, target, skipped } or { ok: false, error }.
 */
export function parseImport(text, { fallbackOwner = 'Me', today = '1970-01-01' } = {}) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "That isn't valid JSON. Use a file made by DeskGrid's Export JSON." };
  }
  const list = Array.isArray(data) ? data : data?.kind === BACKUP_KIND ? data.items : null;
  if (!Array.isArray(list)) return { ok: false, error: "That file isn't a DeskGrid backup." };
  if (data.version > BACKUP_VERSION) return { ok: false, error: 'This backup is from a newer DeskGrid. Update the app first.' };
  if (list.length > MAX_ITEMS) return { ok: false, error: `Too many items (${list.length}). The limit is ${MAX_ITEMS}.` };

  const seen = new Set();
  const items = [];
  let skipped = 0;
  for (const raw of list) {
    const it = sanitizeItem(raw, fallbackOwner, today);
    if (!it) {
      skipped += 1;
      continue;
    }
    if (seen.has(it.id)) it.id = makeId();
    seen.add(it.id);
    items.push(it);
  }
  if (!items.length) return { ok: false, error: 'No usable items found: every item needs a title.' };
  const target = Number.isInteger(data?.target) && data.target > 0 ? data.target : null;
  return { ok: true, items, target, skipped, customTopics: sanitizeCustomTopics(data?.customTopics) };
}

export const activeCount = (items) => items.filter((i) => i.status !== 'Closed').length;
