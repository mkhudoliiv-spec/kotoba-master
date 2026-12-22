/** Is a Japanese text-to-speech voice available on this device? */
export function canSpeakJapanese() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Speak Japanese text using browser TTS.
 * Optional callbacks: onStart / onEnd (also called on error, so UI never stays "playing").
 */
/**
 * Text as the speech engine should hear it. Vocabulary kana can hold notation that is
 * read aloud literally otherwise: alternatives "よん / し", optional parts "(お)くに",
 * placeholders "わたしは...さいです", "・・・からきました".
 */
export function speechText(text) {
  return String(text || '')
    .replace(/\s*[/／]\s*/g, '、')
    .replace(/[()（）]/g, '')
    .replace(/(?:\.{2,}|…+|・{2,})/g, '、')
    .replace(/[〜～~]/g, '')
    .replace(/^、+|、+$/g, '')
    .trim();
}

export function speakJapanese(text, { onStart, onEnd } = {}) {
  if (!canSpeakJapanese()) { onEnd?.(); return false; }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(speechText(text));
  utterance.lang = 'ja-JP';
  utterance.rate = 0.9;
  const voices = window.speechSynthesis.getVoices();
  const jaVoice = voices.find(v => v.lang.startsWith('ja'));
  if (jaVoice) utterance.voice = jaVoice;
  if (onEnd) { utterance.onend = () => onEnd(); utterance.onerror = () => onEnd(); }
  onStart?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

/** Normalize text for comparison in write mode */
export function normalizeText(str) {
  return (str || '').toLowerCase().replace(/[\s\-_—–()[\]]/g, '').trim();
}

/** Punctuation / spacing ignored when comparing Japanese answers */
const JP_IGNORE_RE = /[\s、。，．,.!?！？・〜~「」『』"'`]/g;

/** Only hiragana, katakana, kanji, digits (0-9 / ０-９), ー and 々 are allowed */
const JP_ONLY_RE = /^[\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\u30050-9\uFF10-\uFF19]+$/;

/** Normalize Japanese text: full/half-width unify (NFKC) and strip punctuation */
function normalizeJp(str) {
  return (str || '').normalize('NFKC').replace(JP_IGNORE_RE, '');
}

/**
 * Build accepted variants for an answer like "よんぷん / よんふん" or "はいいろ(の)":
 * handles alternatives separated by slashes and optional parts in parentheses.
 */
function jpVariants(str) {
  if (!str) return [];
  const parts = str.split(/[/／]/);
  return parts.flatMap(part => {
    const s = part.normalize('NFKC');
    const withOpt = normalizeJp(s.replace(/[()[\]]/g, ''));
    const withoutOpt = normalizeJp(s.replace(/\([^)]*\)|\[[^\]]*\]/g, ''));
    return [withOpt, withoutOpt];
  }).filter(Boolean);
}

/**
 * Strict check for write mode: the answer must be written in Japanese
 * (kana / kanji / digits) and match the kana or kanji form.
 */
export function checkJapaneseAnswer(input, item) {
  const val = normalizeJp(input);
  if (!val || !JP_ONLY_RE.test(val)) return false;
  const valid = [...jpVariants(item.kana), ...jpVariants(item.kanji)];
  return valid.includes(val);
}

/** Shuffle an array (Fisher-Yates) */
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Get display text for a word based on kanji mode */
export function getDisplayJp(word, isKanjiMode) {
  return (isKanjiMode && word.kanji) ? word.kanji : word.kana;
}

/** Check if kanji differs from kana */
export function hasKanjiDistinction(word, isKanjiMode) {
  return isKanjiMode && word.kanji && word.kanji !== word.kana;
}

/** Generate lesson metadata from vocabulary data */
export function getLessonsMeta(words) {
  const lessons = new Map();
  words.forEach(w => {
    const key = String(w.lesson);
    if (!lessons.has(key)) {
      lessons.set(key, { id: key, count: 0 });
    }
    lessons.get(key).count++;
  });
  return lessons;
}

/** Lesson labels in Ukrainian */
export const LESSON_LABELS = {
  '2': 'Привітання & Кольори',
  '3': 'Самопочуття',
  '4': 'Катакана 1',
  '5': 'Катакана 2',
  '6': 'Знайомство',
  '7': 'Країни & Цифри',
  '9': 'Предмети',
  '10': 'Вирази & Числа 1–3',
  '11': 'Місця & Числа 4–6',
  '12': 'Місця & Числа 7–9',
  '13': 'Дні тижня, час & Числа',
  '14': 'Години, хвилини & Час',
  '15': 'Великі числа & Ціни',
  '17': 'Фрукти, овочі & すき・きらい',
  '18': 'Сім’я & います・あります',
  '19': 'Відносний час & いつ',
  '20': 'Розпорядок дня & を',
  '21': 'Транспорт & どうやって',
  'custom': 'Власні слова',
};

/**
 * When a lesson was added (YYYY-MM-DD). The newest textbook lesson is shown on top of
 * «Уроки»; lessons added in the last 3 weeks get the «НОВЕ» badge.
 */
export const LESSON_ADDED = {
  '21': '2026-12-18',
};

// JLPT level word lists are stored with lesson = level id ("N5", "N4", "N3")
export const isJlptLesson = (key) => /^N[1-5]$/.test(String(key));

export function getLessonLabel(lesson) {
  const key = String(lesson);
  if (key === 'custom') return 'Власні слова';
  if (isJlptLesson(key)) return `JLPT ${key} · слова`;
  const label = LESSON_LABELS[key];
  return label ? `Урок ${key}: ${label}` : `Урок ${key}`;
}

export function getLessonShortLabel(lesson) {
  const key = String(lesson);
  if (isJlptLesson(key)) return `JLPT ${key}`;
  return key === 'custom' ? 'Власне' : `Урок ${key}`;
}
