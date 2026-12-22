import { useState, useEffect, useCallback, useMemo } from 'react';
import { useVocabulary } from './hooks/useVocabulary';
import { useGrammar } from './hooks/useGrammar';
import { usePersistentState } from './hooks/useAppHooks';
import { useRoute, navigate } from './lib/route';
import { buildSets } from './lib/lessons';
import { useTranslation } from './utils/i18n';
import Nav from './components/shell/Nav';
import LessonsScreen from './screens/LessonsScreen';
import PracticeScreen from './screens/PracticeScreen';
import StudyScreen from './screens/StudyScreen';
import SettingsScreen from './screens/SettingsScreen';
import GrammarScreen from './screens/GrammarScreen';
import Dictionary from './components/Dictionary';
import KanaSection from './components/KanaSection';
import KanjiSection from './components/KanjiSection';
import AddWordModal from './components/AddWordModal';
import Toast from './components/Toast';

// Shell: routes (#/…), navigation and shared data. Screens get everything via props.

const KANJI_MODE_KEY = 'kotoba_kanji_mode';

function sectionOf(parts) {
  const head = parts[0] || 'lessons';
  if (head === 'lesson') return 'lessons';
  return head;
}

export default function App() {
  const { words, loading, addWord, deleteWord, toggleStar, reviewWord, importWords } = useVocabulary();
  const grammar = useGrammar();
  const route = useRoute();
  const t = useTranslation();
  const [isKanjiMode, setIsKanjiMode] = usePersistentState(KANJI_MODE_KEY, true);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '' });
  // Dictionary filter: '' = all words, a set key (lesson, JLPT list, custom, starred)
  const [dictFilter, setDictFilter] = usePersistentState('kotoba_dict_filter', '');

  const showToast = useCallback((msg) => setToast({ visible: true, message: msg }), []);
  const hideToast = useCallback(() => setToast(s => ({ ...s, visible: false })), []);

  const sets = useMemo(() => buildSets(words, grammar.data), [words, grammar.data]);

  useEffect(() => {
    const handler = (e) => importWords(e.detail);
    window.addEventListener('kotoba-import', handler);
    return () => window.removeEventListener('kotoba-import', handler);
  }, [importWords]);

  // Unknown routes → lessons
  const section = sectionOf(route.parts);
  const known = ['lessons', 'practice', 'grammar', 'study', 'dictionary', 'kana', 'kanji', 'settings'];
  useEffect(() => {
    if (!known.includes(section)) navigate('/lessons', { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  // New screen → start at the top (not for tab switches inside one lesson)
  const screenKey = route.parts.slice(0, 2).join('/');
  useEffect(() => { window.scrollTo(0, 0); }, [screenKey]);

  const dictWords = useMemo(() => (dictFilter && sets.byKey.has(dictFilter) ? sets.byKey.get(dictFilter).words : words), [dictFilter, sets, words]);

  const lessonKeys = useMemo(() => [...new Set(words.map(w => String(w.lesson)))], [words]);

  const handleAddWord = (w) => {
    addWord(w);
    showToast(t('wordAddedToast', w.kana));
  };
  const handleDelete = (id) => {
    deleteWord(id);
    showToast(t('wordDeletedToast'));
  };

  if (loading || grammar.loading) {
    return (
      <div className="km-loading">
        <span className="km-logo km-logo--lg font-jp" aria-hidden="true">言</span>
        <p>Завантаження…</p>
      </div>
    );
  }

  const common = { sets, words, isKanjiMode, onToggleStar: toggleStar };

  // Study screens are a focus mode: no navigation around them
  if (section === 'study') {
    return (
      <div className="km-app km-app--focus">
        <StudyScreen {...common} route={route} onReview={reviewWord} allWords={words} />
        <Toast message={toast.message} visible={toast.visible} onHide={hideToast} />
      </div>
    );
  }

  let screen = null;
  if (section === 'lessons') screen = <LessonsScreen {...common} route={route} onAddWord={() => setModalOpen(true)} onOpenSettings={() => navigate('/settings')} />;
  else if (section === 'grammar') screen = <GrammarScreen grammar={grammar.data} route={route} />;
  else if (section === 'practice') screen = <PracticeScreen {...common} onToggleKanjiMode={setIsKanjiMode} />;
  else if (section === 'settings') screen = (
    <SettingsScreen isKanjiMode={isKanjiMode} onToggleKanjiMode={setIsKanjiMode}
      onAddWord={() => setModalOpen(true)} />
  );
  else if (section === 'dictionary') screen = (
    <Page title="Словник">
      <DictionaryFilter sets={sets} value={dictFilter} onChange={setDictFilter} />
      <div className="mode-container">
        <Dictionary words={dictWords} isKanjiMode={isKanjiMode} onToggleStar={toggleStar} onDelete={handleDelete}
          onOpenAdd={() => setModalOpen(true)} showToast={showToast} />
      </div>
    </Page>
  );
  else if (section === 'kana') screen = (
    <Page><div className="mode-container"><KanaSection words={words} /></div></Page>
  );
  else if (section === 'kanji') screen = (
    <Page>
      <div className="mode-container">
        <KanjiSection key={route.parts[1] || ''} isKanjiMode={isKanjiMode} showToast={showToast} openChar={route.parts[1]} />
      </div>
    </Page>
  );

  return (
    <div className="km-app">
      <Nav active={section} />
      <div className="km-main">{screen}</div>
      <AddWordModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSave={handleAddWord} lessonKeys={lessonKeys} />
      <Toast message={toast.message} visible={toast.visible} onHide={hideToast} />
    </div>
  );
}

/** Plain page (optionally with a title) for the sections that keep their own UI */
function Page({ title, children }) {
  return (
    <div className="km-page">
      {title && <header className="km-page__head"><h1 className="km-h1">{title}</h1></header>}
      {children}
    </div>
  );
}

/** Which words the dictionary lists: all, one lesson, a JLPT list, own words or starred */
function DictionaryFilter({ sets, value, onChange }) {
  return (
    <div className="km-dict-filter">
      <label className="km-muted" htmlFor="dict-filter">Показати:</label>
      <select id="dict-filter" value={value} onChange={e => onChange(e.target.value)}>
        <option value="">Усі слова</option>
        <optgroup label="Підручник">
          {sets.book.map(s => <option key={s.key} value={s.key}>Урок {s.num}{s.label ? ` · ${s.label}` : ''}</option>)}
        </optgroup>
        <optgroup label="JLPT">
          {sets.jlpt.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </optgroup>
        <optgroup label="Мої">
          {sets.mine.map(s => <option key={s.key} value={s.key}>{s.label} ({s.words.length})</option>)}
        </optgroup>
      </select>
    </div>
  );
}
