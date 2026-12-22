import { useState, useEffect, useCallback, useRef } from 'react';
import { href } from '../lib/route';
import { FIRST_KEY, STUDY_KEY, SHUFFLE_KEY, readSetting, readRaw } from '../lib/practice';
import { lessonChip } from '../lib/lessons';
import { buildDeck } from '../utils/srs';
import { shuffle, speakJapanese, getDisplayJp } from '../utils/helpers';
import { useTranslation } from '../utils/i18n';
import Icon from '../components/ui/Icon';
import StudyHeader from './StudyHeader';

// Flashcards. Decks (as before the redesign): all words, smart review (due + up to 15 new)
// or hard words. «Не знаю» brings the card back later; in smart/hard decks «Знаю» takes it out.
// Answers feed the spaced-repetition data (onReview).

/** Scale factor for the big glyph, so long words fit on one line */
const glyphSize = (text) => {
  const n = Array.from(text).length;
  return n <= 3 ? 1 : n <= 5 ? 0.74 : 0.53;
};

function hashStr(s) {
  let h = 0;
  const str = String(s);
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function freshDeck(words, studyMode) {
  const deck = buildDeck(words, studyMode);
  return studyMode === 'all' && readSetting(SHUFFLE_KEY, true) ? shuffle(deck) : deck.slice();
}

export default function StudyCards({ words, isKanjiMode, head, backLabel, onReview, onToggleStar }) {
  const t = useTranslation();
  const [studyMode] = useState(() => readRaw(STUDY_KEY, ['all', 'smart', 'hard'], 'all'));
  const [direction] = useState(() => readRaw(FIRST_KEY, ['jp', 'uk', 'mix'], 'jp'));
  const [state, setState] = useState(() => ({ deck: freshDeck(words, studyMode), i: 0, flipped: false, later: 0, known: 0, done: false }));
  const touch = useRef(null);
  const { deck, i, flipped, later, done } = state;
  const n = deck.length;
  const card = n ? deck[Math.min(i, n - 1)] : null;
  // Fresh star state: the deck holds copies taken when the session started
  const w = card ? (words.find(x => x.id === card.id) || card) : null;

  const flip = useCallback(() => setState(s => ({ ...s, flipped: !s.flipped })), []);
  const go = useCallback((d) => setState(s => {
    const ni = s.i + d;
    if (ni < 0) return s;
    if (ni >= s.deck.length) return { ...s, done: true };
    return { ...s, i: ni, flipped: false };
  }), []);

  const answer = useCallback((known) => {
    if (!w) return;
    onReview?.(w.id, known);
    setState(s => {
      const d = s.deck.slice();
      const pos = d.findIndex(x => x.id === w.id);
      if (studyMode === 'all') {
        if (known) {
          return s.i + 1 >= d.length ? { ...s, done: true, known: s.known + 1 } : { ...s, i: s.i + 1, flipped: false, known: s.known + 1 };
        }
        const [c] = d.splice(pos, 1);
        d.push(c);
        return { ...s, deck: d, flipped: false, later: s.later + 1 };
      }
      // smart / hard: a queue — known cards leave it, unknown ones come back 3 cards later
      const [c] = d.splice(pos, 1);
      if (!known) d.splice(Math.min(pos + 3, d.length), 0, c);
      if (!d.length) return { ...s, deck: d, done: true, known: s.known + 1 };
      return { ...s, deck: d, i: Math.min(pos, d.length - 1), flipped: false, later: s.later + (known ? 0 : 1), known: s.known + (known ? 1 : 0) };
    });
  }, [w, onReview, studyMode]);

  // Keyboard (as before): Space flip, ← → previous/next, 1 не знаю, 2 знаю, K listen
  useEffect(() => {
    if (done || !w) return undefined;
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); flip(); }
      else if (e.code === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.code === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.code === 'Digit1') { e.preventDefault(); answer(false); }
      else if (e.code === 'Digit2') { e.preventDefault(); answer(true); }
      else if (e.code === 'KeyK') { e.preventDefault(); speakJapanese(w.kana); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, w, flip, go, answer]);

  // Swipe left/right on the card: next/previous (as before)
  const onTouchStart = (e) => { const p = e.changedTouches[0]; touch.current = { x: p.screenX, y: p.screenY }; };
  const onTouchEnd = (e) => {
    if (!touch.current) return;
    const p = e.changedTouches[0];
    const dx = p.screenX - touch.current.x, dy = p.screenY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (e.cancelable) e.preventDefault();
      go(dx < 0 ? 1 : -1);
    }
  };

  if (!n && !done) {
    return (
      <div className="km-study">
        <StudyHeader {...head} />
        <div className="km-study__body km-done">
          <h1 className="km-h1">{studyMode === 'hard' ? t('hardDoneTitle') : t('smartDoneTitle')}</h1>
          <p className="km-muted">{studyMode === 'hard' ? t('hardDoneSub') : t('smartDoneSub')}</p>
          <div className="km-done__actions"><a className="km-btn km-btn--outline km-btn--lg km-btn--block" href={href(head.back)}>{backLabel}</a></div>
        </div>
      </div>
    );
  }

  const jp = w ? getDisplayJp(w, isKanjiMode) : '';
  const kana = w && jp !== w.kana ? w.kana : '';
  const first = direction === 'mix' ? (w && hashStr(w.id) % 2 ? 'uk' : 'jp') : direction;
  const showJpSide = (first === 'jp') !== flipped;
  const deckName = studyMode === 'smart' ? ' · повторення' : studyMode === 'hard' ? ' · складні' : '';
  const pct = done ? 100 : studyMode === 'all' ? (i / n) * 100 : (state.known / (state.known + n)) * 100;

  return (
    <div className="km-study">
      <StudyHeader {...head} mode={head.mode + deckName} pos={done ? n : Math.min(i + 1, n)} total={n || state.known} pct={pct} />
      {!done ? (
        <div className="km-study__body">
          <div className="km-card-stage">
            <div className="km-flash" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              <button className="km-flash__face" onClick={flip}
                aria-label={flipped ? 'Сховати відповідь' : 'Показати відповідь'}>
                {showJpSide && !flipped && (
                  <>
                    <span className="km-flash__glyph jp-glyph" lang="ja" style={{ '--g': glyphSize(jp) }}>{jp}</span>
                    <span className="km-hint">Торкніться, щоб побачити переклад</span>
                  </>
                )}
                {!showJpSide && !flipped && (
                  <>
                    <span className="km-flash__uk">{w.translation}</span>
                    <span className="km-hint">Торкніться, щоб побачити японською</span>
                  </>
                )}
                {flipped && (
                  <>
                    <span className="km-flash__uk">{w.translation}</span>
                    <span className="km-flash__jp font-jp" lang="ja">{jp}</span>
                    <span className="km-flash__kana">{kana && <span className="font-jp" lang="ja">{kana} </span>}{w.transcription && `[${w.transcription}]`}</span>
                  </>
                )}
              </button>
              <span className="km-chip km-flash__lesson">{lessonChip(w.lesson)}</span>
              <div className="km-flash__tools">
                <button className={`km-round-btn km-star ${w.starred ? 'is-on' : ''}`} onClick={() => onToggleStar?.(w.id)}
                  aria-pressed={!!w.starred} aria-label="Додати до обраних"><Icon name="star" filled={!!w.starred} /></button>
                <button className="km-round-btn" onClick={() => speakJapanese(w.kana)} aria-label="Прослухати слово">
                  <Icon name="speaker" />
                </button>
              </div>
              <span className="km-flash__side" aria-hidden="true">{flipped ? 'ВІДПОВІДЬ' : showJpSide ? 'ЯПОНСЬКОЮ' : 'УКРАЇНСЬКОЮ'}</span>
            </div>
            <div className="km-flash__controls">
              <button className="km-btn km-btn--outline km-flash__prev" onClick={() => go(-1)} disabled={i === 0} aria-label="Попередня картка">
                <Icon name="back" />
              </button>
              <button className="km-btn km-btn--danger-outline" onClick={() => answer(false)}>Не знаю<small>повторити</small></button>
              <button className="km-btn km-btn--dark" onClick={() => answer(true)}>Знаю<small>далі</small></button>
            </div>
            <p className="km-hint km-center">
              {studyMode === 'all' ? `Відкладено до кінця колоди: ${later}` : `Лишилось карток: ${n}`}
              <span className="km-kbd-hint"> · Пробіл — перевернути, ← → гортати, 1 не знаю, 2 знаю, K озвучити</span>
            </p>
          </div>
        </div>
      ) : (
        <div className="km-study__body km-done">
          <span className="km-done__mark jp-glyph" lang="ja" aria-hidden="true">完</span>
          <h1 className="km-h1">Колоду пройдено</h1>
          <p className="km-muted">{studyMode === 'all' ? `Відкладених карток було: ${later}` : `Повторено карток: ${state.known}`}</p>
          <div className="km-done__actions">
            {studyMode === 'all' && (
              <button className="km-btn km-btn--accent km-btn--lg km-btn--block"
                onClick={() => setState({ deck: freshDeck(words, studyMode), i: 0, flipped: false, later: 0, known: 0, done: false })}>Пройти ще раз</button>
            )}
            <a className="km-btn km-btn--outline km-btn--lg km-btn--block" href={href(head.back)}>{backLabel}</a>
          </div>
        </div>
      )}
    </div>
  );
}
