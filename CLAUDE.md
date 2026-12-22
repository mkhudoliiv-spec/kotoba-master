# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Kotoba Master is a client-only React 19 + Vite app for studying Japanese vocabulary and grammar, aimed at Ukrainian speakers (UI text, translations and transcriptions are Ukrainian). There is no backend: content is static JSON in `public/data/`, and all user progress lives in `localStorage`.

## Commands

```bash
npm install
npm run dev       # Vite dev server
npm run build     # production build to dist/
npm run preview   # serve dist/
npm run lint      # oxlint (config: .oxlintrc.json — react + oxc plugins)
npm run deploy    # builds, then publishes dist/ to GitHub Pages via gh-pages
```

There is no test suite.

## Architecture

- **Mobile-first PWA shell.** `src/App.jsx` holds routing, shared data (`useVocabulary`, `useGrammar`) and the toast / add-word modal; screens get everything via props. Navigation (`components/shell/Nav.jsx`) is one `<nav>` styled three ways in `src/styles/app.css`: bottom tab bar below 768px, icon rail 768–1199px, labelled sidebar from 1200px.
- **Routing** is hash-based (`src/lib/route.js`: `useRoute`, `navigate`, `href`, `studyPath`) so it works on the GitHub Pages subpath, offline, and with the phone's Back button. Routes: `#/lessons`, `#/lesson/<key>[/words|grammar|kanji]`, `#/lesson/<key>/grammar/<topicId>`, `#/practice`, `#/grammar[/<topicId>]`, `#/study/<cards|quiz|audio|write|match>?s=<keys>&from=<route>`, `#/dictionary`, `#/kana`, `#/kanji[/<char>]`, `#/settings`.
- **Everything is organised around lessons.** `src/lib/lessons.js` → `buildSets(words, grammar)` builds study "sets": textbook lessons (`kind: 'book'`, from `vocabulary.json` lesson numbers + `grammar.json` topics by `lessons`), JLPT lists (`N5/N4/N3` words + `jlpt-n*` grammar categories), «Власні слова» (`custom`) and «Обрані слова» (`starred`, words with `starred: true`). A lesson's kanji come from its `kanji-…` grammar topic table. A topic listed under several lessons shows «Повторення з уроку N» in the later ones. Also `scopeWords`, `scopeTitle` ("Уроки 19–21"), Ukrainian plurals (`pl`), `lessonChip`.
- **Screens** (`src/screens/`): `LessonsScreen` (phone: list page with the newest lesson as a hero card; ≥768px: list + `LessonDetail` side by side), `LessonDetail` (Картки / Тест / Аудіо-тест buttons for that set, tabs Слова · Граматика · Канджі; grammar topics render through `components/GrammarTopic.jsx` (blocks via `Block` from `components/Grammar.jsx`); kanji link to `#/kanji/<char>`, which opens that card in `KanjiSection`), `PracticeScreen` (scope picker — bottom sheet on phones, a column on wider screens, with a lesson range «з … по …» and «Інвертувати» — mode, settings; for cards also «Які картки»: Усі / Повторення (SRS due + new) / Складні), `StudyScreen` (focus mode without nav) → `StudyCards` (deck from `buildDeck`: in «Усі» «Не знаю» moves the card to the end; in Повторення/Складні a known card leaves the queue and an unknown one comes back 3 cards later; star + speaker on the card; swipe; keys Space/Enter flip, ←/→, 1 не знаю, 2 знаю, K speak), `StudyQuiz` (mixed JP→UA / UA→JP / audio, or audio-only; 4 options that never repeat a translation or a Japanese form; kana + «Прослухати» under the word, for UA→JP only after answering; round of `QUIZ_ROUND`), and the older `WriteMode` / `MatchGame` (Match picks 6 words with distinct translations and Japanese forms); `GrammarScreen` («Граматика»: all topics in one list grouped by the lesson where they first appear, then JLPT; search and category chips; topic pages link back to their lessons), `SettingsScreen` (glyph style, kanji mode, install). No progress stats are shown; cards still call `reviewWord` so SRS data stays up to date.
- Practice settings live in `src/lib/practice.js` and localStorage: `kotoba_practice_scope` (array of set keys; first run falls back to the old `kotoba_selected_lessons`, then the newest lesson), `kotoba_practice_mode`, `kotoba_card_direction` (`jp`/`uk`/`mix`, same key and values as the old app), `kotoba_study_mode` (`all`/`smart`/`hard`, old key), `kotoba_practice_shuffle`; kanji mode is `kotoba_kanji_mode`. The Dictionary page has a lesson / JLPT / «Мої» filter above it (`kotoba_dict_filter`).
- **PWA:** `public/manifest.webmanifest`, `public/icons/*`, `public/sw.js` (network-first pages, cache-first hashed assets, stale-while-revalidate for `data/*.json` and Google Fonts; bump `VERSION` only to drop old caches). The service worker is registered in `main.jsx` for production builds only. `hooks/useAppHooks.js` → `useInstall()` drives the install banner (`components/ui/InstallBanner.jsx`) and the Settings button.
- `Dictionary`, `KanaSection`, `KanjiSection` keep their own UI inside the shell; their colours come from the tokens at the top of `index.css`, which match the new palette.
- `components/Practice.jsx`, `Flashcards.jsx` and `Quiz.jsx` are the pre-redesign word exercises; only `KanjiSection` (kanji training) still uses `Flashcards` / `Quiz`, and `Practice.jsx` is no longer used.
- **`src/hooks/useVocabulary.js`** loads `vocabulary.json` and merges it with `localStorage['kotoba_master_words']`. User state per word (`mastered`, `starred`, `srs`) is copied by `id` onto the JSON entries. Stored words whose `id` isn't in the JSON are kept as custom or imported words. The whole word array is written back to storage on every change. **Word `id`s must stay stable**: changing one drops that word's progress and turns the old stored entry into a custom word.
- **`src/hooks/useGrammar.js`** loads `grammar.json`, which `Grammar.jsx` renders.
- **Kana section** (`KanaSection.jsx`, "Абетки"): 五十音 table for hiragana/katakana with tabs seion / dakuon / yōon. The table data lives in `src/utils/kana.js` (stored as hiragana; katakana is derived by a +0x60 code-point shift; Ukrainian transcription follows the same system as `vocabulary.json`: し → ші, じゃ → джя, りょ → рьо). `KanaCard.jsx` is the per-char overlay (TTS, stroke animation, print vs handwritten, example word from vocabulary); `KanaPractice.jsx` steps through one char or a whole row. No kana progress is stored yet.
- **Writing pad** (`WritingPad.jsx`, used by `KanaPractice` and the "✍ Пропис" view of `KanjiCard`): per character a row of 4 十字マス cells (trace / faint hint / 2× from memory; 2×2 below 480px). `InkCell.jsx` is one cell — SVG underlay + canvas, Pointer Events with `touch-action: none` and palm rejection. Ink strokes are `[x, y, width]` points in the 1024 space (`src/utils/inkPen.js`: midpoint quadratic smoothing, width from stylus pressure or speed). Check mode (`src/utils/strokeCheck.js`) compares each stroke with the next AnimCJK median (resampled mean distance, direction, best match among remaining strokes) after fitting the writer's offset/scale from the strokes already accepted; rejected strokes flash red and the expected one is highlighted in cell 1. `StrokeGlyph.jsx` renders glyph outlines + the brush animation for both `StrokeOrder` and the pad. Mode and hint visibility persist in `localStorage` (`kotoba_pad_mode`, `kotoba_pad_hint`).
- **`src/hooks/useKanji.js`** loads `kanji.json` for the Kanji section (`KanjiSection.jsx`: one flat kanji grid with no JLPT level split — all N5 kanji, then the N4/N3 ones, numbered by position; `KanjiCard.jsx`, reading rules, trainers, printable A4 worksheets in `KanjiPrintWorksheet.jsx`). Kanji progress is stored in `localStorage['kotoba_jlpt_progress']` (the key predates the section rename — keep it). Old JLPT-word progress in that key is picked up by `useVocabulary` for `jlpt_w_*` ids.
- The hooks fetch from several candidate paths (`/kotoba-master/data/...`, `./data/...`, `/data/...`) so the app works under the GitHub Pages subpath and locally. `vite.config.js` uses `base: './'`.
- **`src/utils/srs.js`** implements spaced repetition with Leitner boxes (`BOX_INTERVALS`). It decides which words go into the smart-review queue (due words + up to `NEW_PER_SESSION` new ones) and the "hard words" queue. Flashcards call `reviewWord(id, known)`.
- **`src/utils/helpers.js`** has TTS (`speakJapanese`, browser `ja-JP` speech synthesis; text goes through `speechText`, which reads `a / b` as `a、b`, drops `( )`, `〜` and `...`/`・・・`, so notation in `kana` isn't spoken literally), the strict answer check for write mode (`checkJapaneseAnswer`: the answer must be Japanese script; it accepts `/`-separated alternatives and optional `(...)` parts from `kana`/`kanji`), and `LESSON_LABELS`.
- **`src/utils/i18n.js`** is a `{ key: { uk, en } }` dictionary. Values can be strings or functions that take arguments. `t()` currently always returns `uk`. Some components still hardcode Ukrainian strings.
- Importing from the Dictionary goes through a `window` `CustomEvent('kotoba-import')`, which App listens for.
- Styling: `src/styles/app.css` (new shell and screens, `km-` classes, palette tokens `--km-*`) on top of `src/index.css` (older sections). No CSS framework. Web fonts are linked in `index.html`.
- **Glyph style**: big showcase Japanese glyphs (kanji card/tiles, flashcards, quiz question) use the `jp-glyph` class, whose font follows `<html data-jp-style>` (`brush` Yuji Syuku, `school` 教科書体/Klee One, `pen` Zen Kurenaido, `print` Noto Sans JP). `src/hooks/useGlyphStyle.js` holds it (`localStorage['kotoba_glyph_style']`), `GlyphStyleSwitch.jsx` changes it. Ordinary Japanese text stays on `.font-jp` (Noto Sans JP); print worksheets stay on Klee One. `GlyphCompare.jsx` shows print vs handwritten form with notes from `src/utils/glyphNotes.js`.

## Content data

### `public/data/vocabulary.json`
A flat array of `{ id, lesson, kana, kanji?, romaji?, transcription, translation }`. IDs follow `u<lesson>_<n>`. `lesson` is a number, `"custom"`, or a JLPT level (`"N5"`, `"N4"`, `"N3"`) for the JLPT word lists, whose ids are `jlpt_w_<level>_<word>`.

### `public/data/grammar.json`
`{ categories: [{id, title, icon, color}], topics: [...] }`. Each topic has `id`, `category`, `lessons: [n]`, `pattern`, `title`, `summary`, `blocks`. Block types:
- `heading` / `text` / `tip` / `warn` — `{ text }`
- `formula` — `{ text, meaning? }`
- `examples` — `{ items: [{ jp, tr?, uk }] }`
- `table` — `{ head: [], rows: [[]] }`

Text fields support `**highlight**` markup; use `
` for line breaks (table cells render `white-space: pre-line`, raw `<br/>` would show as text). JLPT grammar topics use categories `jlpt-n5` / `jlpt-n4` / `jlpt-n3` and `lessons: []`.

### `public/data/kanji.json`
`{ levels: [{id, title, description, totalKanji}], kanji: [...], rules: [...] }`. Kanji ids are `jlpt_k_<codepoint hex>`. `scripts/fetch-jlpt-data.mjs` and `scripts/build-jlpt-n5.mjs` generate/extend it (and JLPT words into `vocabulary.json`).

### Stroke data
- `public/data/strokes-kanji.json` / `strokes-kana.json` — brush-shaped stroke order (Japanese standard) from AnimCJK, built by `npm run fetch:strokes` (`scripts/fetch-animcjk.mjs`, pinned to one AnimCJK commit). Entries are `{ s: [outline d], m: [median points] }` in a 1024×1024 viewBox (already converted from AnimCJK's flipped-y format); `{ f: 'kanjivg', s }` marks a KanjiVG fallback. AnimCJK splits some long kana strokes (あ, ぬ, の, る…) into 2–3 outline pieces whose medians share points; the script joins them back into one stroke (outlines as subpaths of one `d`, the first piece's full median), so `s.length` = the real stroke count. Re-run the script after adding kanji to `kanji.json`. Loaded lazily via `src/utils/strokeData.js`, animated by `StrokeOrder.jsx`. Licences (Arphic PL for kanji, LGPL-3 for kana) ship in `public/licenses/animcjk/` — keep them.
- `public/data/kanji-strokes.json` — KanjiVG centrelines (`scripts/fetch-kanjivg.mjs`), still used by the print worksheets.

### Adding a new lesson
Recent commits follow this pattern:
1. Append words to `vocabulary.json`.
2. Append topics to `grammar.json` (including a `kanji-…` topic for the lesson's kanji).
3. Add the lesson's label to `LESSON_LABELS` in `src/utils/helpers.js`, and the date it was added to `LESSON_ADDED` (the newest lesson is shown on top of «Уроки»; lessons added in the last 3 weeks get the «НОВЕ» badge).
