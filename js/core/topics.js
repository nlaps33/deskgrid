// Which topics are active, and building custom topics. Pure functions, no DOM.
import { TOPICS } from '../data/topics.js';
import { packTopics } from '../data/packs.js';
import { licenseAllows } from '../data/plans.js';

const MAX_CUSTOM = 50;
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const lines = (v, max, n) =>
  (Array.isArray(v) ? v : String(v || '').split(/\r?\n/))
    .map((x) => clean(String(x), max))
    .filter(Boolean)
    .slice(0, n);

/** Starter topics, plus pack topics (bundle) and custom topics (either unlock). */
export function activeTopics(license, customTopics = []) {
  return [
    ...TOPICS,
    ...(licenseAllows(license, 'packs') ? packTopics() : []),
    ...(licenseAllows(license, 'customTopics') ? customTopics : []),
  ];
}

/**
 * Build a custom topic from form input. Keywords are comma-separated; checklist and
 * watch-outs are one per line. Returns { ok, topic } or { ok: false, error }.
 */
export function makeCustomTopic(input, existing = []) {
  const name = clean(input.name, 60);
  if (!name) return { ok: false, error: 'Give the topic a name.' };
  if (existing.some((t) => t.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: 'You already have a topic with that name.' };
  if (existing.length >= MAX_CUSTOM) return { ok: false, error: `You can keep up to ${MAX_CUSTOM} custom topics.` };
  const keywords = [...new Set((Array.isArray(input.keywords) ? input.keywords : String(input.keywords || '').split(',')).map((k) => clean(String(k), 40).toLowerCase()).filter(Boolean))].slice(0, 20);
  if (!keywords.length) return { ok: false, error: 'Add at least one keyword, so DeskGrid can spot the topic in items.' };
  const checklist = lines(input.checklist, 200, 12);
  if (!checklist.length) return { ok: false, error: 'Add at least one checklist step.' };
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'topic';
  let id = `ct-${slug}`;
  for (let i = 2; existing.some((t) => t.id === id); i++) id = `ct-${slug}-${i}`;
  return {
    ok: true,
    topic: { id, name, keywords, checklist, standardNote: clean(input.standardNote, 400), watchOuts: lines(input.watchOuts, 200, 8), custom: true },
  };
}

const slugOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The topic a link asks for with ?topic=<value>: an active topic's id ("invoice") or its name as a slug
 * ("invoice-question"). Returns that topic's id, or '' when nothing active matches. Pack and custom
 * topics only match when `topics` (the active list) includes them, so a link never unlocks anything.
 */
export function topicFromParam(value, topics = []) {
  const v = slugOf(String(value || '').slice(0, 80));
  if (!v) return '';
  const t = topics.find((x) => x.id === v) || topics.find((x) => slugOf(x.name) === v);
  return t ? t.id : '';
}

/** Re-check custom topics loaded from storage or a backup; drops anything unusable. */
export function sanitizeCustomTopics(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const r = makeCustomTopic(raw, out);
    if (r.ok) out.push(r.topic);
  }
  return out;
}
