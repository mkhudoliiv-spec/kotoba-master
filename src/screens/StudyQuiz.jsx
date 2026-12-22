import { useState, useEffect, useCallback, useRef } from 'react';
import { href } from '../lib/route';
import { QUIZ_ROUND, SHUFFLE_KEY, readSetting } from '../lib/practice';
import { shuffle, speakJapanese, canSpeakJapanese, getDisplayJp } from '../utils/helpers';
import Icon from '../components/ui/Icon';
import StudyHeader from './StudyHeader';
import { lessonChip } from '../lib/lessons';

// Test with 4 options. Mixed mode: every question is randomly JP→UA, UA→JP or audio-only
// (audio questions offer options in Japanese or Ukrainian at random). Audio test: audio only.

const TYPE = {
  jp: { tag: 'JP → UA', cls: 'jp', prompt: () => 'Що означає це слово?' },
  uk: { tag: 'UA → JP', cls: 'uk', prompt: () => 'Як це японською?' },
  audio: { tag: 'Аудіо', cls: 'audio', prompt: (q) => (q.optLang === 'jp' ? 'Яке слово ви почули? Оберіть японською' : 'Що означає почуте слово?') },
};

const norm = (s) => String(s || '').trim().toLowerCase();

function buildRound(words, allWords, audioOnly, only) {
  // The same word can sit in two lessons under different ids — ask it once
  const seen = new Set();
  const pool = (only?.length ? only : words).filter(w => {
    const k = `${w.kana}|${norm(w.translation)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const ordered = readSetting(SHUFFLE_KEY, true) ? shuffle(pool) : pool.slice();
  const picked = ordered.slice(0, QUIZ_ROUND);
  // Distractors come from the studied words; small scopes borrow from the whole vocabulary
  const distractorPool = words.length >= 4 ? words : allWords;
  return picked.map((w, k) => {
    const type = audioOnly ? 'audio' : (k === 0 ? 'jp' : ['jp', 'uk', 'audio'][Math.floor(Math.random() * 3)]);
    const optLang = type === 'jp' ? 'uk' : type === 'uk' ? 'jp' : (Math.random() < 0.5 ? 'uk' : 'jp');
    // No two options may look the same: skip words that share a translation or a Japanese form
    // with the answer or with an option already taken (e.g. バス乗り場 / バス停 — «автобусна зупинка»)
    const others = [];
    const seenUk = new Set([norm(w.translation)]);
    const seenJp = new Set([w.kana, w.kanji].filter(Boolean));
    for (const x of shuffle(distractorPool)) {
      if (others.length === 3) break;
      if (x.id === w.id || seenUk.has(norm(x.translation)) || seenJp.has(x.kana) || (x.kanji && seenJp.has(x.kanji))) continue;
      others.push(x);
      seenUk.add(norm(x.translation));
      seenJp.add(x.kana);
      if (x.kanji) seenJp.add(x.kanji);
    }
    return { w, type, optLang, opts: shuffle([w, ...others]) };
  });
}

const glyphSize = (text) => {
  const n = Array.from(text).length;
  return n <= 3 ? 1 : n <= 5 ? 0.74 : 0.53;
};

export default function StudyQuiz({ words, allWords, isKanjiMode, head, backLabel, audioOnly }) {
  const [round, setRound] = useState(() => buildRound(words, allWords, audioOnly));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [wrong, setWrong] = useState([]);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [audio, setAudio] = useState({ played: false, playing: false, hint: false });
  const nextRef = useRef(null);

  const total = round.length;
  const q = round[Math.min(i, total - 1)];
  const answered = picked !== null;
  const correct = answered && q.opts[picked].id === q.w.id;
  const t = TYPE[q.type];
  const jp = getDisplayJp(q.w, isKanjiMode);
  const kana = jp === q.w.kana ? '' : q.w.kana;

  const play = useCallback((word) => {
    const ok = speakJapanese(word.kana, {
      onStart: () => setAudio(a => ({ ...a, played: true, playing: true })),
      onEnd: () => setAudio(a => ({ ...a, playing: false })),
    });
    if (!ok) setAudio(a => ({ ...a, played: true, playing: false }));
  }, []);

  const pick = useCallback((k) => {
    if (picked !== null) return;
    const right = q.opts[k].id === q.w.id;
    setPicked(k);
    if (right) setScore(s => s + 1); else setWrong(ws => [...ws, q.w]);
    if (q.type !== 'audio') speakJapanese(q.w.kana);
    setTimeout(() => nextRef.current?.focus(), 0);
  }, [picked, q]);

  const next = useCallback(() => {
    if (picked === null) return;
    if (i + 1 >= total) { setDone(true); return; }
    const nq = round[i + 1];
    setI(i + 1);
    setPicked(null);
    setAudio({ played: false, playing: false, hint: false });
    // The click on «Далі» is a user gesture, so the browser lets audio start right away
    if (nq.type === 'audio') play(nq.w);
  }, [picked, i, total, round, play]);

  const restart = (only) => {
    const r = buildRound(words, allWords, audioOnly, only);
    setRound(r); setI(0); setPicked(null); setWrong([]); setScore(0); setDone(false);
    setAudio({ played: false, playing: false, hint: false });
    if (r[0].type === 'audio') play(r[0].w);
  };

  // Keyboard (desktop): 1–4 answer, Space listen, Enter next
  useEffect(() => {
    if (done) return undefined;
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key >= '1' && e.key <= '4') { const k = Number(e.key) - 1; if (q.opts[k]) { e.preventDefault(); pick(k); } }
      else if (e.key === ' ' && q.type === 'audio') { e.preventDefault(); play(q.w); }
      else if (e.key === 'Enter' && picked !== null && document.activeElement !== nextRef.current) { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, q, pick, play, next, picked]);

  const pct = ((done ? total : i + (answered ? 1 : 0)) / total) * 100;
  const audioCaption = audio.playing ? 'Звучить…' : audio.played ? 'Натисніть, щоб прослухати ще раз' : 'Натисніть, щоб прослухати';

  return (
    <div className="km-study">
      <StudyHeader {...head} pos={Math.min(i + 1, total)} total={total} pct={pct} accent />

      {!done ? (
        <div className="km-study__body">
          <div className="km-quiz">
            <section className="km-quiz__main" aria-label="Питання">
              <div className="km-qcard">
                <span className="km-chip km-qcard__lesson">{lessonChip(q.w.lesson)}</span>
                <span className={`km-chip km-qcard__tag km-qcard__tag--${t.cls}`}>{t.tag}</span>

                {q.type === 'jp' && (
                  <>
                    <span className="km-qcard__glyph jp-glyph" lang="ja" style={{ '--g': glyphSize(jp) }}>{jp}</span>
                    {kana && <span className="km-qcard__kana font-jp" lang="ja">{kana}</span>}
                  </>
                )}
                {q.type === 'uk' && <span className="km-qcard__uk">{q.w.translation}</span>}
                {q.type === 'audio' && (
                  <>
                    <button className={`km-play ${audio.playing ? 'is-playing' : ''}`} onClick={() => play(q.w)}
                      aria-label={audio.played ? 'Прослухати ще раз' : 'Прослухати слово'}>
                      <Icon name="speakerLoud" size={40} />
                    </button>
                    <span className="km-muted" aria-live="polite">{canSpeakJapanese() ? audioCaption : 'Озвучення недоступне в цьому браузері'}</span>
                    {!answered && !audio.hint && (
                      <button className="km-link-btn km-link-btn--blue" onClick={() => setAudio(a => ({ ...a, hint: true }))}>Не чути? Показати кану</button>
                    )}
                    {!answered && audio.hint && <span className="km-qcard__hint font-jp" lang="ja">{q.w.kana}</span>}
                  </>
                )}
                {answered && (
                  <span className="km-qcard__reveal"><span className="font-jp" lang="ja">{jp}{kana && ` · ${kana}`}</span> — {q.w.translation}</span>
                )}
                {/* Listening: always for JP → UA; for UA → JP only after answering, so it is no hint */}
                {(q.type === 'jp' || (q.type === 'uk' && answered)) && (
                  <button className="km-listen" onClick={() => speakJapanese(q.w.kana)}>
                    <Icon name="speaker" size={18} />Прослухати
                  </button>
                )}
              </div>

              <h2 className="km-quiz__prompt">{t.prompt(q)}</h2>

              <div className="km-options" role="group" aria-label="Варіанти відповіді">
                {q.opts.map((o, k) => {
                  const right = o.id === q.w.id;
                  const state = answered ? (right ? 'is-right' : picked === k ? 'is-wrong' : 'is-dim') : '';
                  const ojp = getDisplayJp(o, isKanjiMode);
                  const sub = ojp === o.kana ? '' : o.kana;
                  return (
                    <button key={o.id} className={`km-option ${state}`} onClick={() => pick(k)} aria-disabled={answered}>
                      <kbd className="km-option__key" aria-hidden="true">{k + 1}</kbd>
                      {q.optLang === 'jp' ? (
                        <span className="km-option__text">
                          <span className="km-option__jp font-jp" lang="ja">{ojp}</span>
                          {sub && <span className="km-option__sub font-jp" lang="ja">{sub}</span>}
                        </span>
                      ) : (
                        <span className="km-option__text"><span className="km-option__uk">{o.translation}</span></span>
                      )}
                      <span className="km-option__mark" aria-hidden="true">{state === 'is-right' ? '✓' : state === 'is-wrong' ? '✕' : ''}</span>
                    </button>
                  );
                })}
              </div>

              <div className="km-quiz__foot">
                <span className={`km-feedback ${answered ? (correct ? 'is-right' : 'is-wrong') : ''}`} aria-live="polite">
                  {!answered ? 'Оберіть відповідь' : correct ? '✓ Правильно!' : '✕ Неправильно — правильну відповідь виділено'}
                </span>
                <button ref={nextRef} className={`km-btn km-btn--lg ${answered ? 'km-btn--dark' : 'km-btn--disabled'}`}
                  onClick={next} aria-disabled={!answered}>{i + 1 >= total ? 'Результат' : 'Далі'}</button>
              </div>
            </section>

            <aside className="km-quiz__aside">
              <div className="km-card km-card--pad">
                <h2 className="km-label">{wrong.length ? `Помилки · ${wrong.length}` : 'Помилок поки немає'}</h2>
                {wrong.length > 0 && (
                  <ul className="km-mini-list">
                    {wrong.map(m => (
                      <li key={m.id}><span className="font-jp" lang="ja">{getDisplayJp(m, isKanjiMode)}</span><span className="km-muted">{m.translation}</span></li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="km-keys">
                <b>Клавіатура</b><br /><kbd>1</kbd>–<kbd>4</kbd> обрати відповідь<br /><kbd>Пробіл</kbd> прослухати (аудіо)<br /><kbd>Enter</kbd> далі
              </div>
            </aside>
          </div>
        </div>
      ) : (
        <div className="km-study__body">
          <div className="km-result">
            <div className="km-result__score"><span className="km-muted">Результат</span><b>{score} / {total}</b></div>
            <h2 className="km-h2">{wrong.length ? `Помилки в цій сесії · ${wrong.length}` : 'Без помилок — чудово!'}</h2>
            {wrong.length > 0 && (
              <ul className="km-words km-words--compact">
                {wrong.map(m => {
                  const mjp = getDisplayJp(m, isKanjiMode);
                  return (
                    <li key={m.id} className="km-word">
                      <span className="km-word__jp font-jp" lang="ja">{mjp}</span>
                      <span className="km-word__sub font-jp">{mjp === m.kana ? '' : m.kana}</span>
                      <span className="km-word__uk">{m.translation}</span>
                      <span className="km-word__actions"><span className="km-chip">{lessonChip(m.lesson)}</span></span>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="km-result__actions">
              {wrong.length > 0 && <button className="km-btn km-btn--accent km-btn--lg" onClick={() => restart(wrong)}>Повторити лише помилки</button>}
              <button className="km-btn km-btn--outline km-btn--lg" onClick={() => restart()}>Пройти ще раз</button>
              <a className="km-btn km-btn--outline km-btn--lg" href={href(head.back)}>{backLabel}</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
