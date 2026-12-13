// Paste-from-spreadsheet import. Rows copied from Excel or Google Sheets arrive tab-separated;
// a CSV file or CSV text arrives comma-separated. Pure functions, no DOM.
// Values are only ever stored as text: nothing is evaluated, and DeskGrid's CSV export
// neutralises a leading = + - @ again, so a pasted formula can't run later in a spreadsheet.
import { STATUSES, PRIORITIES, CATEGORIES } from '../data/sample.js';
import { sanitizeItem } from './backup.js';

export const MAX_ROWS = 2000;

/** Split CSV/TSV text into rows of cells. Handles "quoted" cells, doubled quotes and line breaks in quotes. */
export function splitRows(text, delim) {
  const src = String(text || '').replace(/^﻿/, '');
  const d = delim || (/\t/.test(src.split(/\r?\n/).find((l) => l.trim()) || '') ? '\t' : ',');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === d) row.push(cell), (cell = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell), rows.push(row), (row = []), (cell = '');
    } else cell += c;
  }
  if (cell !== '' || row.length) row.push(cell), rows.push(row);
  return { rows: rows.filter((r) => r.some((c) => c.trim())), delim: d };
}

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

// Header names people use, mapped to DeskGrid fields (compared without case, spaces or punctuation).
const HEADERS = {
  title: ['title', 'item', 'items', 'what', 'task', 'job', 'description', 'followup', 'subject'],
  contact: ['customer', 'client', 'contact', 'company', 'name'],
  status: ['status', 'state'],
  owner: ['owner', 'assigned', 'assignedto', 'assignee'],
  priority: ['priority', 'pri'],
  category: ['category', 'type'],
  nextStep: ['nextstep', 'nextaction', 'next', 'action', 'todo'],
  nextDue: ['nextdue', 'due', 'duedate', 'checkin', 'nextcheckin', 'checkindue', 'followupdate', 'date'],
  lastTouch: ['lasttouch', 'lastcontact', 'lastcontacted', 'lastcall'],
  waitingSince: ['waitingsince'],
  closedAt: ['closedat', 'closed', 'closedon'],
  note: ['note', 'notes', 'latestnote', 'comment', 'comments'],
};
const FIELD_BY_HEADER = new Map(Object.entries(HEADERS).flatMap(([f, names]) => names.map((n) => [n, f])));

/** Which DeskGrid field each column holds, or null when the first row isn't a header row. */
export function mapHeader(cells) {
  const map = cells.map((c) => FIELD_BY_HEADER.get(norm(c)) || null);
  return map.includes('title') ? map : null;
}

const STATUS_WORDS = {
  waiting: 'Waiting on reply',
  waitingonreply: 'Waiting on reply',
  done: 'Closed',
  complete: 'Closed',
  completed: 'Closed',
  closed: 'Closed',
  open: 'New',
  todo: 'New',
  inprogress: 'In progress',
  started: 'In progress',
  scheduled: 'Scheduled',
  followup: 'Needs follow-up',
  needsfollowup: 'Needs follow-up',
};
const pick = (v, list) => list.find((x) => norm(x) === norm(v));
export const toStatus = (v) => pick(v, STATUSES) || STATUS_WORDS[norm(v)] || undefined;

const pad = (n) => String(n).padStart(2, '0');
/** 2026-12-09, 12/9/2026, 12/9/26 (US order) or "Dec 9, 2026" → 2026-12-09; anything else → null. */
export function toDate(v) {
  const s = String(v || '').trim();
  let m;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) return valid(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/))) return valid(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[1], +m[2]);
  if (/[a-z]/i.test(s) && /\d{4}/.test(s)) {
    const t = new Date(s);
    if (!Number.isNaN(t.getTime())) return valid(t.getFullYear(), t.getMonth() + 1, t.getDate());
  }
  return null;
}
function valid(y, mo, d) {
  const t = new Date(y, mo - 1, d);
  return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d ? `${y}-${pad(mo)}-${pad(d)}` : null;
}

// DeskGrid's own CSV export writes '=... so a spreadsheet won't run it; take that guard off again.
const cleanCell = (c) => c.trim().replace(/^'(?=[=+\-@])/, '');

/**
 * Parse pasted rows. Returns { ok: true, items, skipped, header: [field names used] | null }
 * or { ok: false, error }. With no header row, column A is the item and the rest is ignored.
 */
export function parseSheet(text, { fallbackOwner = 'Me', today = '1970-01-01' } = {}) {
  const { rows } = splitRows(text);
  if (!rows.length) return { ok: false, error: 'Paste some rows first: copy them in Excel or Google Sheets, then paste here.' };
  const header = mapHeader(rows[0]);
  const body = header ? rows.slice(1) : rows;
  if (body.length > MAX_ROWS) return { ok: false, error: `Too many rows (${body.length}). Paste up to ${MAX_ROWS} at a time.` };
  const map = header || ['title'];

  const items = [];
  let skipped = 0;
  for (const cells of body) {
    const raw = {};
    map.forEach((field, i) => {
      if (field && cells[i] !== undefined && raw[field] === undefined) raw[field] = cleanCell(cells[i]);
    });
    const status = toStatus(raw.status || '') || 'New';
    const it = sanitizeItem(
      {
        // A customer/client column is kept in the item name, so it stays searchable.
        title: raw.title && raw.contact ? `${raw.title} · ${raw.contact}` : raw.title,
        status,
        owner: raw.owner,
        priority: pick(raw.priority || '', PRIORITIES),
        category: pick(raw.category || '', CATEGORIES),
        nextStep: raw.nextStep,
        nextDue: toDate(raw.nextDue),
        lastTouch: toDate(raw.lastTouch),
        waitingSince: toDate(raw.waitingSince),
        closedAt: toDate(raw.closedAt),
        notes: raw.note ? [{ at: today, text: raw.note }] : [],
      },
      fallbackOwner,
      today,
    );
    if (it) items.push(it);
    else skipped += 1;
  }
  if (!items.length) return { ok: false, error: 'No rows with an item name found. Put the item in column A, or add a header row with "Item".' };
  return { ok: true, items, skipped, header: header ? [...new Set(header.filter(Boolean))] : null };
}
