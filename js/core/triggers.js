// Topic / Keyword Trigger matching. Pure functions, no DOM.
//
// v1 matches keywords locally. To use a real AI model later, implement `suggestTopics`
// against your own endpoint (see README "Wire real AI") and keep the same return shape.
import { TOPICS } from '../data/topics.js';

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const compiled = new Map();
function patternFor(keyword) {
  if (!compiled.has(keyword)) {
    compiled.set(keyword, new RegExp(`(^|[^a-z0-9])${escapeRe(keyword.toLowerCase())}($|[^a-z0-9])`, 'i'));
  }
  return compiled.get(keyword);
}

/** Topics whose keywords appear in `text`. Returns [{ topic, hits: [keyword] }]. */
export function matchTopics(text, topics = TOPICS) {
  if (!text || !text.trim()) return [];
  const out = [];
  for (const topic of topics) {
    const hits = topic.keywords.filter((k) => patternFor(k).test(text));
    if (hits.length) out.push({ topic, hits });
  }
  return out;
}

/** All searchable text on an item, for matching. */
export function itemText(item) {
  return [item.title, item.nextStep, item.category, ...(item.notes || []).map((n) => n.text)].join(' \n ');
}

export function itemMatchesTopic(item, topicId, topics = TOPICS) {
  return matchTopics(itemText(item), topics).some((m) => m.topic.id === topicId);
}

export function topicById(id, topics = TOPICS) {
  return topics.find((t) => t.id === id) || null;
}

/** Plain text of a topic for the clipboard. part: 'checklist' | 'note' | 'watch' | 'all'. */
export function topicAsText(topic, part = 'all') {
  const checklist = topic.checklist.map((c) => `[ ] ${c}`).join('\n');
  const watch = topic.watchOuts.map((w) => `- ${w}`).join('\n');
  if (part === 'checklist') return checklist;
  if (part === 'note') return topic.standardNote;
  if (part === 'watch') return watch;
  return `${topic.name}\n\nChecklist\n${checklist}\n\nStandard note\n${topic.standardNote}\n\nWatch-outs\n${watch}`;
}

/**
 * Adapter for a real AI endpoint. v1: local keyword match only.
 * Later: POST { text } to config.aiEndpoint and map the reply to [{ topic, hits }].
 */
export async function suggestTopics(text, { aiEndpoint } = {}) {
  if (!aiEndpoint) return matchTopics(text);
  const res = await fetch(aiEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, topics: TOPICS.map((t) => ({ id: t.id, name: t.name })) }),
  });
  if (!res.ok) return matchTopics(text);
  const { topicIds = [] } = await res.json();
  return topicIds.map((id) => ({ topic: topicById(id), hits: [] })).filter((m) => m.topic);
}
