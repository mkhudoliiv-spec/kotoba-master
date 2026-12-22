import { useMemo } from 'react';
import { href } from '../lib/route';
import { scopeTitle, scopeWords } from '../lib/lessons';
import WriteMode from '../components/WriteMode';
import MatchGame from '../components/MatchGame';
import StudyCards from './StudyCards';
import StudyQuiz from './StudyQuiz';
import StudyHeader from './StudyHeader';

// Focus mode for one study session: #/study/<mode>?s=<set keys>&from=<return route>

const LABELS = { cards: 'картки', quiz: 'тест', audio: 'аудіо-тест', write: 'письмо', match: 'пари' };

export default function StudyScreen({ route, sets, allWords, isKanjiMode, onReview, onToggleStar }) {
  const mode = LABELS[route.parts[1]] ? route.parts[1] : 'quiz';
  const keys = useMemo(() => (route.query.get('s') || '').split(',').filter(Boolean), [route.query]);
  const back = route.query.get('from') || '/practice';
  const words = useMemo(() => scopeWords(keys, sets), [keys, sets]);
  const scope = scopeTitle(keys, sets);
  const backLabel = back.startsWith('/lesson') ? 'До уроку' : 'До практики';
  const head = { back, scope, mode: LABELS[mode] };

  if (!words.length) {
    return (
      <div className="km-study">
        <StudyHeader {...head} />
        <div className="km-empty km-empty--page">
          <p>У вибраних уроках немає слів.</p>
          <a className="km-btn km-btn--dark" href={href(back)}>{backLabel}</a>
        </div>
      </div>
    );
  }

  const common = { words, allWords, isKanjiMode, head, backLabel };
  // key: a new scope or mode starts a fresh session
  const k = `${mode}:${keys.join(',')}`;
  if (mode === 'cards') return <StudyCards key={k} {...common} onReview={onReview} onToggleStar={onToggleStar} />;
  if (mode === 'quiz' || mode === 'audio') return <StudyQuiz key={k} {...common} audioOnly={mode === 'audio'} />;

  return (
    <div className="km-study">
      <StudyHeader {...head} />
      <div className="km-study__legacy mode-container">
        {mode === 'write'
          ? <WriteMode words={words} allWords={allWords} />
          : <MatchGame words={words} allWords={allWords} isKanjiMode={isKanjiMode} />}
      </div>
    </div>
  );
}
