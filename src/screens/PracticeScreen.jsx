import { useState, useEffect, useRef, useCallback } from 'react';
import { useMediaQuery, usePersistentState, useRawSetting, WIDE_QUERY } from '../hooks/useAppHooks';
import { href, studyPath } from '../lib/route';
import { scopeTitle, scopeWords, wordsLabel } from '../lib/lessons';
import { MODES, SCOPE_KEY, MODE_KEY, FIRST_KEY, STUDY_KEY, SHUFFLE_KEY, initialScope, startLabel } from '../lib/practice';
import { getSrsCounts } from '../utils/srs';
import Icon from '../components/ui/Icon';

// «Практика»: what to study (lessons, JLPT lists, own words), how, and settings.
// Phones pick lessons in a bottom sheet; tablets and desktops show the list as a column.

export default function PracticeScreen({ sets, isKanjiMode, onToggleKanjiMode }) {
  const wide = useMediaQuery(WIDE_QUERY);
  const [scope, setScope] = usePersistentState(SCOPE_KEY, () => initialScope(sets.newest?.key));
  const [mode, setMode] = usePersistentState(MODE_KEY, 'quiz');
  const [first, setFirst] = useRawSetting(FIRST_KEY, ['jp', 'uk', 'mix'], 'jp');
  const [studyMode, setStudyMode] = useRawSetting(STUDY_KEY, ['all', 'smart', 'hard'], 'all');
  const [shuffleOn, setShuffleOn] = usePersistentState(SHUFFLE_KEY, true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const valid = scope.filter(k => sets.byKey.has(k));
  const words = scopeWords(valid, sets);
  const n = words.length;
  const title = scopeTitle(valid, sets);
  const modeId = MODES.some(m => m.id === mode) ? mode : 'quiz';
  const counts = getSrsCounts(words);
  const cardsN = studyMode === 'smart' ? counts.smart : studyMode === 'hard' ? counts.hard : n;

  const picker = <ScopePicker sets={sets} scope={valid} setScope={setScope} />;

  const options = (
    <>
      <section className="km-section">
        <h2 className="km-label">2 · ЯК ВЧИМО</h2>
        <div className="km-modes" role="radiogroup" aria-label="Режим">
          {MODES.map(m => (
            <button key={m.id} role="radio" aria-checked={modeId === m.id}
              className={`km-mode ${modeId === m.id ? 'is-on' : ''}`} onClick={() => setMode(m.id)}>
              <span className="km-radio" aria-hidden="true" />
              <span className="km-mode__text">
                <span className="km-mode__title">{m.title}</span>
                <span className="km-mode__desc">{m.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="km-section">
        <h2 className="km-label">3 · НАЛАШТУВАННЯ</h2>
        <div className="km-card">
          {modeId === 'cards' && (
            <div className="km-setting">
              <span id="deck-label">Які картки</span>
              <div className="km-seg km-seg--dark" role="radiogroup" aria-labelledby="deck-label">
                {[['all', `Усі · ${n}`], ['smart', `Повторення · ${counts.smart}`], ['hard', `Складні · ${counts.hard}`]].map(([id, label]) => (
                  <button key={id} role="radio" aria-checked={studyMode === id}
                    className={`km-seg__btn ${studyMode === id ? 'is-on' : ''}`} onClick={() => setStudyMode(id)}>{label}</button>
                ))}
              </div>
              <span className="km-hint">«Повторення» — слова, яким час повторитися, і до 15 нових; «Складні» — ті, на які ви відповідали «Не знаю».</span>
            </div>
          )}
          <div className="km-setting">
            <span id="first-label">Спершу на картці</span>
            <div className="km-seg km-seg--dark" role="radiogroup" aria-labelledby="first-label">
              {[['jp', 'Японською'], ['uk', 'Українською'], ['mix', 'Впереміш']].map(([id, label]) => (
                <button key={id} role="radio" aria-checked={first === id}
                  className={`km-seg__btn ${first === id ? 'is-on' : ''}`} onClick={() => setFirst(id)}>{label}</button>
              ))}
            </div>
          </div>
          <Switch label="Показувати канджі (інакше лише кана)" on={isKanjiMode} onChange={onToggleKanjiMode} />
          <Switch label="Перемішати порядок слів" on={shuffleOn} onChange={setShuffleOn} />
        </div>
      </section>
    </>
  );

  const start = n > 0 && (modeId !== 'cards' || cardsN > 0)
    ? <a className="km-btn km-btn--accent km-btn--lg km-btn--block" href={href(studyPath(modeId, valid, '/practice'))}>{startLabel(modeId, n, cardsN)}</a>
    : (wide
      ? <div className="km-empty km-empty--dashed km-empty--slim">{n ? startLabel(modeId, n, cardsN) : 'Позначте хоча б один урок зі словами'}</div>
      : n
        ? <div className="km-empty km-empty--dashed km-empty--slim">{startLabel(modeId, n, cardsN)}</div>
        : <button className="km-btn km-btn--outline km-btn--lg km-btn--block" onClick={() => setSheetOpen(true)}>Спершу оберіть, що вчити</button>);

  if (wide) {
    return (
      <div className="km-split">
        <div className="km-split__list km-split__list--wide">
          <div className="km-practice-col">
            <h1 className="km-h1">Практика</h1>
            <h2 className="km-label">1 · ЩО ВЧИМО</h2>
            {picker}
          </div>
        </div>
        <div className="km-split__detail">
          <div className="km-practice-main">
            <div className="km-summary">
              <div className="km-summary__text">
                <span className="km-summary__eyebrow">ОБРАНО</span>
                <span className="km-summary__title">{title}</span>
                <span className="km-summary__meta">{n ? wordsLabel(n) : 'Позначте уроки ліворуч'}</span>
              </div>
            </div>
            {options}
            {start}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="km-page km-practice">
      <h1 className="km-h1">Практика</h1>
      <section className="km-section">
        <h2 className="km-label">1 · ЩО ВЧИМО</h2>
        <button className="km-scope-btn" onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
          <span className="km-scope-btn__text">
            <span className="km-scope-btn__title">{title}</span>
            <span className="km-scope-btn__meta">{n ? wordsLabel(n) : 'Натисніть, щоб обрати уроки'}</span>
          </span>
          <span className="km-scope-btn__action">Змінити</span>
        </button>
      </section>
      {options}
      <div className="km-sticky-cta">{start}</div>
      {sheetOpen && (
        <Sheet title="Що вчимо" onClose={closeSheet}
          footer={<button className="km-btn km-btn--dark km-btn--lg km-btn--block" onClick={() => setSheetOpen(false)}>
            {n ? `Готово · ${wordsLabel(n)}` : 'Закрити'}</button>}>
          {picker}
        </Sheet>
      )}
    </div>
  );
}

function Switch({ label, on, onChange }) {
  return (
    <button role="switch" aria-checked={!!on} className="km-switch-row" onClick={() => onChange(!on)}>
      <span>{label}</span>
      <span className={`km-switch ${on ? 'is-on' : ''}`} aria-hidden="true"><span /></span>
    </button>
  );
}

function ScopePicker({ sets, scope, setScope }) {
  const allBook = sets.book.map(s => s.key);
  const quick = [
    ['Останній урок', allBook.slice(0, 1)],
    ['Останні 3', allBook.slice(0, 3)],
    ['Усі уроки', allBook],
  ];
  const same = (a) => a.length === scope.length && a.every(k => scope.includes(k));
  const toggle = (k) => setScope(scope.includes(k) ? scope.filter(x => x !== k) : [...scope, k]);
  const groups = [['ПІДРУЧНИК', sets.book], ['JLPT', sets.jlpt], ['МОЇ', sets.mine]];
  const nums = sets.book.map(s => s.num).sort((a, b) => a - b);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const applyRange = () => {
    const lo = Math.min(Number(from), Number(to)), hi = Math.max(Number(from), Number(to));
    setScope(sets.book.filter(s => s.num >= lo && s.num <= hi).map(s => s.key));
  };
  const invert = () => setScope(sets.all.filter(s => s.words.length && !scope.includes(s.key)).map(s => s.key));

  return (
    <div className="km-picker">
      <div className="km-picker__quick">
        {quick.map(([label, keys]) => (
          <button key={label} aria-pressed={same(keys)} className={`km-chip-btn ${same(keys) ? 'is-on' : ''}`}
            onClick={() => setScope(keys)}>{label}</button>
        ))}
        <button className="km-link-btn" onClick={() => setScope([])} disabled={!scope.length}>Очистити</button>
      </div>
      <div className="km-picker__range">
        <span>Уроки з</span>
        <select value={from} onChange={e => setFrom(e.target.value)} aria-label="Перший урок діапазону">
          <option value="">–</option>{nums.map(k => <option key={k} value={k}>{k}</option>)}
        </select>
        <span>по</span>
        <select value={to} onChange={e => setTo(e.target.value)} aria-label="Останній урок діапазону">
          <option value="">–</option>{nums.map(k => <option key={k} value={k}>{k}</option>)}
        </select>
        <button className="km-btn km-btn--outline km-btn--sm" onClick={applyRange} disabled={from === '' || to === ''}>Обрати</button>
        <button className="km-link-btn" onClick={invert}>Інвертувати</button>
      </div>
      {groups.map(([gt, items]) => (
        <div key={gt} className="km-picker__group">
          <div className="km-picker__gtitle">{gt}</div>
          <ul>
            {items.map(s => {
              const on = scope.includes(s.key);
              return (
                <li key={s.key}>
                  <button role="checkbox" aria-checked={on} className={`km-check ${on ? 'is-on' : ''}`} onClick={() => toggle(s.key)}>
                    <span className="km-check__box" aria-hidden="true"><Icon name="check" size={14} strokeWidth={3.5} /></span>
                    <span className="km-check__label">
                      {s.kind === 'book' ? <><b>Урок {s.num}</b>{s.label ? ` · ${s.label}` : ''}</> : <b>{s.label}</b>}
                    </span>
                    <span className="km-check__count">{s.words.length || '—'}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Bottom sheet (phones). Escape or the dimmed area closes it. */
export function Sheet({ title, onClose, footer, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="km-sheet">
      <button className="km-sheet__scrim" onClick={onClose} aria-label="Закрити" tabIndex={-1} />
      <div className="km-sheet__panel" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <span className="km-sheet__handle" aria-hidden="true" />
        <div className="km-row km-row--between km-sheet__head">
          <h2 className="km-h2 km-h2--lg">{title}</h2>
          <button className="km-icon-btn km-icon-btn--plain" onClick={onClose} aria-label="Закрити"><Icon name="close" /></button>
        </div>
        <div className="km-sheet__body">{children}</div>
        {footer && <div className="km-sheet__foot">{footer}</div>}
      </div>
    </div>
  );
}
