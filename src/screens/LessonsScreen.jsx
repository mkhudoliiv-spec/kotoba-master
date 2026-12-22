import { useState, useMemo } from 'react';
import { useMediaQuery, WIDE_QUERY } from '../hooks/useAppHooks';
import { href } from '../lib/route';
import { setTitle, setMeta, isNewLesson, addedLabel, wordsLabel } from '../lib/lessons';
import { getDisplayJp } from '../utils/helpers';
import Icon from '../components/ui/Icon';
import InstallBanner from '../components/ui/InstallBanner';
import LessonDetail from './LessonDetail';

// «Уроки»: on phones a list page and a separate lesson page;
// from tablet width up, list and lesson side by side.

const SEGMENTS = [
  { id: 'book', label: 'Підручник' },
  { id: 'jlpt', label: 'JLPT' },
  { id: 'mine', label: 'Мої слова' },
];

export default function LessonsScreen({ sets, words, isKanjiMode, onToggleStar, onAddWord, route, onOpenSettings }) {
  const wide = useMediaQuery(WIDE_QUERY);
  const inLesson = route.parts[0] === 'lesson';
  const selectedKey = inLesson ? route.parts[1] : (wide ? sets.newest?.key : null);
  const selected = selectedKey ? sets.byKey.get(selectedKey) : null;
  const [seg, setSeg] = useState(() => selected?.kind || 'book');

  const detail = selected && (
    <LessonDetail key={selected.key} set={selected} sets={sets} wide={wide}
      tab={route.parts[2]} topicId={route.parts[2] === 'grammar' ? route.parts[3] : null}
      isKanjiMode={isKanjiMode} onToggleStar={onToggleStar} onAddWord={onAddWord} />
  );

  if (!wide) {
    if (inLesson) return selected ? detail : <Missing />;
    return (
      <LessonList sets={sets} words={words} seg={seg} setSeg={setSeg} isKanjiMode={isKanjiMode}
        wide={false} onOpenSettings={onOpenSettings} />
    );
  }

  return (
    <div className="km-split">
      <div className="km-split__list">
        <LessonList sets={sets} words={words} seg={seg} setSeg={setSeg} isKanjiMode={isKanjiMode}
          wide selectedKey={selected?.key} />
      </div>
      <div className="km-split__detail">{selected ? detail : <Missing />}</div>
    </div>
  );
}

function Missing() {
  return (
    <div className="km-empty km-empty--page">
      <p>Такого уроку немає.</p>
      <a className="km-btn km-btn--dark" href={href('/lessons')}>До уроків</a>
    </div>
  );
}

function LessonList({ sets, words, seg, setSeg, isKanjiMode, wide, selectedKey, onOpenSettings }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const list = seg === 'book' ? sets.book : seg === 'jlpt' ? sets.jlpt : sets.mine;
  const hero = !wide && seg === 'book' && !q ? sets.newest : null;
  const rows = hero ? list.filter(s => s !== hero) : list;

  const found = useMemo(() => {
    if (!q) return null;
    const lessons = sets.all.filter(s => s.kind !== 'mine' || s.words.length).filter(s =>
      `${setTitle(s)} ${s.label}`.toLowerCase().includes(q) || (s.kind === 'book' && String(s.num) === q));
    const ws = words.filter(w =>
      [w.kana, w.kanji, w.translation, w.transcription, w.romaji].some(x => x && String(x).toLowerCase().includes(q)),
    ).slice(0, 40);
    return { lessons, words: ws };
  }, [q, sets, words]);

  return (
    <div className="km-lessons">
      <header className="km-lessons__head">
        <div className="km-row km-row--between">
          <h1 className="km-h1">Уроки</h1>
          {!wide && (
            <button className="km-icon-btn" onClick={onOpenSettings} aria-label="Налаштування">
              <Icon name="settings" />
            </button>
          )}
        </div>
        <label className="km-search">
          <Icon name="search" size={18} />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Знайти урок або слово" aria-label="Знайти урок або слово" />
        </label>
        {!q && (
          <div className="km-seg" role="tablist" aria-label="Набір уроків">
            {SEGMENTS.map(s => (
              <button key={s.id} role="tab" aria-selected={seg === s.id}
                className={`km-seg__btn ${seg === s.id ? 'is-on' : ''}`} onClick={() => setSeg(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="km-lessons__body">
        {!found && <InstallBanner />}

        {found ? (
          <SearchResults found={found} isKanjiMode={isKanjiMode} />
        ) : (
          <>
            {hero && <Hero set={hero} />}
            {!wide && <h2 className="km-h2">{seg === 'book' ? `Попередні уроки · ${rows.length}` : seg === 'jlpt' ? 'Рівні JLPT' : 'Мої набори'}</h2>}
            <ul className={`km-list ${wide ? 'km-list--nav' : ''}`}>
              {rows.map(s => (
                <li key={s.key}>
                  <LessonRow set={s} active={s.key === selectedKey} wide={wide} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

function tileText(s) {
  if (s.kind === 'book') return s.num;
  if (s.kind === 'jlpt') return s.key;
  return s.key === 'starred' ? '★' : '+';
}

function LessonRow({ set, active, wide }) {
  const isNew = set.kind === 'book' && isNewLesson(set.key);
  return (
    <a className={`km-lrow ${active ? 'is-active' : ''}`} href={href(`/lesson/${set.key}`)}
      aria-current={active ? 'true' : undefined}>
      <span className={`km-tile km-tile--${set.kind}`}>{tileText(set)}</span>
      <span className="km-lrow__text">
        <span className="km-lrow__title">{set.kind === 'book' ? (set.label || setTitle(set)) : set.label}</span>
        <span className="km-lrow__meta">
          {isNew && <span className="km-badge km-badge--new">НОВЕ</span>}
          {setMeta(set)}
        </span>
      </span>
      {!wide && <Icon name="chevron" size={18} className="km-muted-icon" />}
    </a>
  );
}

function Hero({ set }) {
  const isNew = isNewLesson(set.key);
  const [main, sub] = (set.label || '').split(' & ');
  return (
    <section className="km-hero" aria-label="Останній урок">
      <div className="km-hero__eyebrow">
        {isNew ? <><span className="km-badge km-badge--new">НОВЕ</span><span>{addedLabel(set.key)}</span></> : <span>ОСТАННІЙ УРОК</span>}
      </div>
      <div>
        <div className="km-hero__title">Урок {set.num}{main ? ` · ${main}` : ''}</div>
        {sub && <div className="km-hero__sub font-jp">{sub}</div>}
      </div>
      <div className="km-hero__meta">{setMeta(set)}</div>
      <div className="km-grid2">
        <a className="km-btn km-btn--light" href={href(`/lesson/${set.key}`)}>Відкрити урок</a>
        <a className="km-btn km-btn--ghost-dark" href={href(`/study/cards?s=${set.key}&from=${encodeURIComponent('/lesson/' + set.key)}`)}>Вчити слова</a>
      </div>
    </section>
  );
}

function SearchResults({ found, isKanjiMode }) {
  if (!found.lessons.length && !found.words.length) {
    return <div className="km-empty"><p>Нічого не знайдено.</p></div>;
  }
  return (
    <>
      {found.lessons.length > 0 && (
        <>
          <h2 className="km-h2">Уроки</h2>
          <ul className="km-list">
            {found.lessons.map(s => <li key={s.key}><LessonRow set={s} /></li>)}
          </ul>
        </>
      )}
      {found.words.length > 0 && (
        <>
          <h2 className="km-h2">Слова · {wordsLabel(found.words.length)}{found.words.length === 40 ? '+' : ''}</h2>
          <ul className="km-list">
            {found.words.map(w => (
              <li key={w.id}>
                <a className="km-lrow" href={href(`/lesson/${w.lesson}`)}>
                  <span className="km-lrow__text">
                    <span className="km-lrow__title font-jp">{getDisplayJp(w, isKanjiMode)}</span>
                    <span className="km-lrow__meta">{w.kana} · {w.translation}</span>
                  </span>
                  <span className="km-chip">{/^\d+$/.test(String(w.lesson)) ? `Урок ${w.lesson}` : String(w.lesson) === 'custom' ? 'Власне' : w.lesson}</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
