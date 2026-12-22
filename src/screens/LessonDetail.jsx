import { href, navigate, studyPath } from '../lib/route';
import { setTitle, setMeta } from '../lib/lessons';
import { speakJapanese, getDisplayJp } from '../utils/helpers';
import GrammarTopic from '../components/GrammarTopic';
import Icon from '../components/ui/Icon';

// One lesson (or JLPT list / own words): practice buttons, then Слова · Граматика · Канджі.

export default function LessonDetail({ set, wide, tab, topicId, isKanjiMode, onToggleStar, onAddWord }) {
  const tabs = [
    { id: 'words', label: 'Слова', count: set.words.length, show: true },
    { id: 'grammar', label: 'Граматика', count: set.topics.length, show: set.topics.length > 0 },
    { id: 'kanji', label: 'Канджі', count: set.kanji.length, show: set.kanji.length > 0 },
  ].filter(t => t.show);
  const current = tabs.some(t => t.id === tab) ? tab : 'words';
  const base = `/lesson/${set.key}`;
  const from = base;
  const hasWords = set.words.length > 0;
  const topicIdx = topicId ? set.topics.findIndex(t => t.id === topicId) : -1;

  const eyebrow = set.kind === 'book' ? `УРОК ${set.num}` : set.kind === 'jlpt' ? 'JLPT' : 'МОЇ СЛОВА';
  const title = set.kind === 'book' ? (set.label || setTitle(set)) : set.label;

  return (
    <article className="km-lesson">
      <div className="km-lesson__head">
        {!wide && (
          <a className="km-back" href={href('/lessons')}><Icon name="back" />Уроки</a>
        )}
        <div>
          <div className="km-eyebrow">{eyebrow}</div>
          <h1 className="km-lesson__title">{title}</h1>
          <div className="km-lesson__meta">{setMeta(set)}</div>
        </div>
        {hasWords && (
          <div className="km-actions">
            <a className="km-action km-action--primary" href={href(studyPath('cards', [set.key], from))}>
              <Icon name="practice" /><span>Картки</span>
            </a>
            <a className="km-action" href={href(studyPath('quiz', [set.key], from))}>
              <Icon name="test" /><span>Тест</span>
            </a>
            <a className="km-action" href={href(studyPath('audio', [set.key], from))}>
              <Icon name="headphones" /><span>Аудіо-тест</span>
            </a>
          </div>
        )}
      </div>

      <div className="km-tabs" role="tablist" aria-label="Зміст уроку">
        {tabs.map(t => (
          <button key={t.id} role="tab" aria-selected={current === t.id}
            className={`km-tabs__btn ${current === t.id ? 'is-on' : ''}`}
            onClick={() => navigate(`${base}/${t.id}`, { replace: true })}>
            {t.label} <span className="km-tabs__count">{t.count}</span>
          </button>
        ))}
      </div>

      <div className="km-lesson__body">
        {current === 'words' && (hasWords
          ? <WordList words={set.words} isKanjiMode={isKanjiMode} onToggleStar={onToggleStar} />
          : <EmptySet set={set} onAddWord={onAddWord} />)}

        {current === 'grammar' && topicIdx < 0 && (
          <ul className="km-topics">
            {set.topics.map(t => (
              <li key={t.id}>
                <a className="km-topic" href={href(`${base}/grammar/${t.id}`)}>
                  <span className="km-topic__text">
                    <span className="km-topic__pattern font-jp">{t.pattern}</span>
                    <span className="km-topic__title">{t.title}</span>
                    {t.repeatFrom && <span className="km-topic__note">Повторення з уроку {t.repeatFrom}</span>}
                  </span>
                  <Icon name="chevron" size={18} className="km-muted-icon" />
                </a>
              </li>
            ))}
          </ul>
        )}

        {current === 'grammar' && topicIdx >= 0 && (
          <GrammarTopic topic={set.topics[topicIdx]} index={topicIdx} total={set.topics.length}
            backHref={`${base}/grammar`} backLabel="Усі теми уроку"
            topicHref={(t) => `${base}/grammar/${t.id}`}
            prev={set.topics[topicIdx - 1]} next={set.topics[topicIdx + 1]}
            note={set.topics[topicIdx].repeatFrom ? `Повторення з уроку ${set.topics[topicIdx].repeatFrom}` : null} />
        )}

        {current === 'kanji' && (
          <>
            <ul className="km-kanji">
              {set.kanji.map(k => (
                <li key={k.char}>
                  <a className="km-kanji__item" href={href(`/kanji/${k.char}`)}>
                    <span className="km-kanji__char jp-glyph" lang="ja">{k.char}</span>
                    <span className="km-kanji__text">
                      <span className="km-kanji__meaning">{k.meaning}</span>
                      <span className="km-kanji__read font-jp">{k.readings}</span>
                    </span>
                    <Icon name="chevron" size={18} className="km-muted-icon" />
                  </a>
                </li>
              ))}
            </ul>
            <p className="km-hint">Відкрийте канджі, щоб побачити порядок рис і пропис.</p>
          </>
        )}
      </div>
    </article>
  );
}

function WordList({ words, isKanjiMode, onToggleStar }) {
  return (
    <ul className="km-words">
      {words.map(w => {
        const jp = getDisplayJp(w, isKanjiMode);
        const kana = jp === w.kana ? '' : w.kana;
        return (
          <li key={w.id} className="km-word">
            <span className="km-word__jp font-jp" lang="ja">{jp}</span>
            <span className="km-word__sub">
              {kana && <span className="font-jp" lang="ja">{kana}</span>}
              {kana && w.transcription && ' · '}
              {w.transcription}
            </span>
            <span className="km-word__uk">{w.translation}</span>
            <span className="km-word__actions">
              <button className="km-icon-btn km-icon-btn--plain" onClick={() => speakJapanese(w.kana)}
                aria-label={`Прослухати ${jp}`}><Icon name="speaker" size={18} /></button>
              <button className={`km-icon-btn km-icon-btn--plain km-star ${w.starred ? 'is-on' : ''}`}
                onClick={() => onToggleStar(w.id)} aria-pressed={!!w.starred}
                aria-label={`Обране: ${jp}`}><Icon name="star" size={18} filled={!!w.starred} /></button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function EmptySet({ set, onAddWord }) {
  return (
    <div className="km-empty km-empty--dashed">
      <p>{set.key === 'starred'
        ? 'Позначайте слова зірочкою ★ у будь-якому уроці — вони з’являться тут.'
        : 'Тут будуть слова, які ви додасте вручну.'}</p>
      {set.key === 'custom' && onAddWord && (
        <button className="km-btn km-btn--dark" onClick={onAddWord}><Icon name="plus" size={18} />Додати слово</button>
      )}
    </div>
  );
}
