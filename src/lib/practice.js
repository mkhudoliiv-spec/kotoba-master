import { pl } from './lessons';

// Practice settings shared by the Practice screen and the study screens.

export const SCOPE_KEY = 'kotoba_practice_scope';
export const MODE_KEY = 'kotoba_practice_mode';
// Raw-string keys shared with the pre-redesign flashcards, so old choices carry over
export const FIRST_KEY = 'kotoba_card_direction';   // 'jp' | 'uk' | 'mix'
export const STUDY_KEY = 'kotoba_study_mode';       // 'all' | 'smart' | 'hard'
export const SHUFFLE_KEY = 'kotoba_practice_shuffle';

export const QUIZ_ROUND = 20;
export const WRITE_ROUND = 10;

export const MODES = [
  { id: 'cards', title: 'Картки', desc: 'Слово на картці — перевертайте, щоб побачити переклад', icon: 'practice' },
  { id: 'quiz', title: 'Тест', desc: '4 варіанти · JP→UA, UA→JP та аудіо впереміш', icon: 'test' },
  { id: 'audio', title: 'Аудіо-тест', desc: 'Лише на слух · варіанти японською або українською', icon: 'headphones' },
  { id: 'write', title: 'Письмо', desc: 'Напишіть слово японською — каною або канджі', icon: 'pen' },
  { id: 'match', title: 'Пари', desc: 'Знайдіть пари «слово — переклад» на час', icon: 'pairs' },
];

/** Plain string setting (not JSON), limited to allowed values */
export function readRaw(key, allowed, fallback) {
  try {
    const v = localStorage.getItem(key);
    return allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
}
export function writeRaw(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
}

export function readSetting(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Initial scope: saved one, else the old lesson filter, else the newest lesson */
export function initialScope(newestKey) {
  const saved = readSetting(SCOPE_KEY, null);
  if (Array.isArray(saved)) return saved.map(String);
  const legacy = readSetting('kotoba_selected_lessons', null);
  if (Array.isArray(legacy) && legacy.length) return legacy.map(String);
  return newestKey ? [newestKey] : [];
}

/** n = words in scope; cardsN = cards in the chosen deck (smart review / hard words can be fewer) */
export function startLabel(mode, n, cardsN = n) {
  if (!n) return 'Оберіть, що вчити';
  if (mode === 'cards') {
    if (!cardsN) return 'Немає карток для цього вибору';
    return `Почати · ${cardsN} ${pl(cardsN, 'картка', 'картки', 'карток')}`;
  }
  if (mode === 'quiz' || mode === 'audio') {
    const q = Math.min(QUIZ_ROUND, n);
    return n > QUIZ_ROUND ? `Почати · ${q} питань із ${n} слів` : `Почати · ${q} ${pl(q, 'питання', 'питання', 'питань')}`;
  }
  if (mode === 'write') { const q = Math.min(WRITE_ROUND, n); return `Почати · ${q} ${pl(q, 'слово', 'слова', 'слів')}`; }
  return 'Почати · 6 пар';
}
