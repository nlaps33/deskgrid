// Date helpers. Dates are stored as ISO strings ("2026-12-07" or full ISO for timestamps).
const DAY = 86400000;

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

// Calendar days, not 24-hour steps: a DST day is 23 or 25 hours long.
export function addDays(d, n) {
  const x = startOfDay(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function isoDate(d) {
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const day = String(x.getDate()).padStart(2, '0');
  return `${x.getFullYear()}-${m}-${day}`;
}

export function parseDate(s) {
  if (!s) return null;
  // Date-only strings are local days, not UTC midnight.
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(s);
}

/** Whole days from `today` to `s` (negative = in the past). */
export function daysFrom(s, today = new Date()) {
  const d = parseDate(s);
  if (!d) return null;
  return Math.round((startOfDay(d) - startOfDay(today)) / DAY);
}

export function relDay(s, today = new Date()) {
  const n = daysFrom(s, today);
  if (n === null) return '—';
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n < 0 ? `${-n} d ago` : `in ${n} d`;
}

/** Monday of the week containing `d`. */
export function weekStart(d = new Date()) {
  const x = startOfDay(d);
  const dow = (x.getDay() + 6) % 7; // Mon = 0
  return addDays(x, -dow);
}

export function shortDate(s) {
  const d = parseDate(s);
  if (!d) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
