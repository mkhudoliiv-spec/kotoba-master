import { LESSON_LABELS, LESSON_ADDED, isJlptLesson } from '../utils/helpers';

// Builds the lesson model the whole UI is organised around.
// A "set" is anything you can study: a textbook lesson, a JLPT word list,
// your own words, or the words you starred.

const plain = (s) => String(s || '').replace(/\*\*/g, '');
const NEW_DAYS = 21;

export const pl = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
};
export const wordsLabel = (n) => `${n} ${pl(n, 'слово', 'слова', 'слів')}`;
export const topicsLabel = (n) => `${n} ${pl(n, 'тема', 'теми', 'тем')}`;
export const lessonsLabel = (n) => `${n} ${pl(n, 'урок', 'уроки', 'уроків')}`;

/** Kanji of a lesson come from its "kanji-…" grammar topic table: [kanji, meaning, readings, examples] */
function kanjiFromTopic(topic) {
  const table = topic.blocks.find(b => b.type === 'table');
  if (!table) return [];
  return table.rows.map(r => ({
    char: plain(r[0]).trim(),
    meaning: plain(r[1]).trim(),
    readings: plain(r[2]).replace(/\n/g, ' · ').trim(),
  })).filter(k => k.char);
}

const isKanjiTopic = (t) => String(t.id).startsWith('kanji');

export function isNewLesson(key, now = Date.now()) {
  const d = LESSON_ADDED[key];
  if (!d) return false;
  return now - new Date(d).getTime() < NEW_DAYS * 86400000;
}

export function addedLabel(key) {
  const d = LESSON_ADDED[key];
  if (!d) return '';
  return 'додано ' + new Date(d).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
}

export function buildSets(words, grammar) {
  const topics = grammar?.topics || [];
  const book = new Map();
  const ensure = (num) => {
    const key = String(num);
    if (!book.has(key)) {
      book.set(key, { key, kind: 'book', num: Number(num), label: LESSON_LABELS[key] || '', words: [], topics: [], kanji: [] });
    }
    return book.get(key);
  };

  const jlpt = new Map(['N5', 'N4', 'N3'].map(l => [l, { key: l, kind: 'jlpt', label: `JLPT ${l}`, words: [], topics: [], kanji: [] }]));
  const custom = { key: 'custom', kind: 'mine', label: 'Власні слова', words: [], topics: [], kanji: [] };

  for (const w of words) {
    const k = String(w.lesson);
    if (/^\d+$/.test(k)) ensure(k).words.push(w);
    else if (isJlptLesson(k)) {
      if (!jlpt.has(k)) jlpt.set(k, { key: k, kind: 'jlpt', label: `JLPT ${k}`, words: [], topics: [], kanji: [] });
      jlpt.get(k).words.push(w);
    } else custom.words.push(w);
  }

  for (const t of topics) {
    const lessons = t.lessons || [];
    if (lessons.length) {
      const first = Math.min(...lessons);
      for (const n of lessons) {
        const s = ensure(n);
        if (isKanjiTopic(t)) s.kanji.push(...kanjiFromTopic(t));
        else s.topics.push({ ...t, repeatFrom: first < n ? first : null });
      }
    } else {
      const m = /^jlpt-(n\d)$/.exec(t.category || '');
      if (m) {
        const k = m[1].toUpperCase();
        if (!jlpt.has(k)) jlpt.set(k, { key: k, kind: 'jlpt', label: `JLPT ${k}`, words: [], topics: [], kanji: [] });
        jlpt.get(k).topics.push({ ...t, repeatFrom: null });
      }
    }
  }

  const starred = { key: 'starred', kind: 'mine', label: 'Обрані слова', words: words.filter(w => w.starred), topics: [], kanji: [] };

  const bookList = [...book.values()].sort((a, b) => b.num - a.num);
  const all = [...bookList, ...jlpt.values(), custom, starred];
  const byKey = new Map(all.map(s => [s.key, s]));
  return { book: bookList, jlpt: [...jlpt.values()], mine: [custom, starred], all, byKey, newest: bookList[0] || null };
}

/** Title shown for a set: "Урок 21", "JLPT N5", "Обрані слова" */
export function setTitle(s) {
  if (!s) return '';
  return s.kind === 'book' ? `Урок ${s.num}` : s.label;
}

export function setMeta(s) {
  if (s.key === 'custom' && !s.words.length) return 'поки порожньо · додаються вручну';
  if (s.key === 'starred' && !s.words.length) return 'позначайте ★ у будь-якому уроці';
  const parts = [wordsLabel(s.words.length)];
  if (s.topics.length) parts.push(topicsLabel(s.topics.length));
  if (s.kanji.length) parts.push(`${s.kanji.length} канджі`);
  return parts.join(' · ');
}

/** Words of several sets, without duplicates (a starred word can also be in its lesson) */
export function scopeWords(keys, sets) {
  const seen = new Set();
  const out = [];
  for (const k of keys) {
    const s = sets.byKey.get(k);
    if (!s) continue;
    for (const w of s.words) {
      if (!seen.has(w.id)) { seen.add(w.id); out.push(w); }
    }
  }
  return out;
}

/** "Урок 21", "Уроки 19–21", "Уроки 14, 19–21 + JLPT N5" */
export function scopeTitle(keys, sets) {
  const valid = keys.filter(k => sets.byKey.has(k));
  if (!valid.length) return 'Нічого не обрано';
  const order = sets.book.map(s => s.key).reverse(); // ascending
  const nums = order.filter(k => valid.includes(k));
  const ranges = [];
  for (const k of nums) {
    const last = ranges[ranges.length - 1];
    if (last && order.indexOf(k) === order.indexOf(last[1]) + 1) last[1] = k;
    else ranges.push([k, k]);
  }
  const parts = [];
  if (nums.length) {
    parts.push(ranges.length > 3
      ? lessonsLabel(nums.length)
      : (nums.length === 1 ? 'Урок ' : 'Уроки ') + ranges.map(r => r[0] === r[1] ? r[0] : `${r[0]}–${r[1]}`).join(', '));
  }
  for (const k of valid) {
    const s = sets.byKey.get(k);
    if (s.kind !== 'book') parts.push(s.label);
  }
  return parts.join(' + ');
}

/** Small lesson label on cards and questions: "Урок 21", "N5", "Власне слово" */
export function lessonChip(lesson) {
  const k = String(lesson);
  if (/^\d+$/.test(k)) return `Урок ${k}`;
  if (k === 'custom') return 'Власне слово';
  return k;
}
