import { useState, useMemo } from 'react';
import { useMediaQuery, WIDE_QUERY } from '../hooks/useAppHooks';
import { href } from '../lib/route';
import { LESSON_LABELS } from '../utils/helpers';
import GrammarTopic from '../components/GrammarTopic';
import Icon from '../components/ui/Icon';

// «Граматика»: every topic in one place, to review without opening lessons one by one.
// Grouped by the lesson where a topic first appears, then the JLPT lists.
// Phones: list page and topic page; tablet/desktop: list and topic side by side.

const plain = (s) => String(s || '').replace(/\*\*/g, '');
const firstLesson = (t) => (t.lessons?.length ? Math.min(...t.lessons) : Infinity);
const JLPT_ORDER = { 'jlpt-n5': 0, 'jlpt-n4': 1, 'jlpt-n3': 2 };

export default function GrammarScreen({ grammar, route }) {
  const wide = useMediaQuery(WIDE_QUERY);
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');

  const categories = useMemo(() => grammar?.categories || [], [grammar]);
  const ordered = useMemo(() => {
    const topics = (grammar?.topics || []).map((t, i) => ({ t, i }));
    return topics.sort((a, b) => {
      const la = firstLesson(a.t), lb = firstLesson(b.t);
      if (la !== lb) return la - lb;
      const ja = JLPT_ORDER[a.t.category] ?? 9, jb = JLPT_ORDER[b.t.category] ?? 9;
      return ja - jb || a.i - b.i;
    }).map(x => x.t);
  }, [grammar]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => ordered.filter(t => {
    if (cat !== 'all' && t.category !== cat) return false;
    if (!q) return true;
    return [t.title, t.pattern, t.summary, plain(JSON.stringify(t.blocks))].some(s => String(s).toLowerCase().includes(q));
  }), [ordered, cat, q]);

  const groups = useMemo(() => {
    const out = [];
    for (const t of visible) {
      const n = firstLesson(t);
      const key = n === Infinity ? t.category : `L${n}`;
      const title = n === Infinity
        ? (categories.find(c => c.id === t.category)?.title || 'Інше')
        : `Урок ${n}${LESSON_LABELS[n] ? ` · ${LESSON_LABELS[n]}` : ''}`;
      const last = out[out.length - 1];
      if (last && last.key === key) last.items.push(t);
      else out.push({ key, title, items: [t] });
    }
    return out;
  }, [visible, categories]);

  const topicId = route.parts[1];
  const openId = topicId || (wide ? visible[0]?.id : null);
  const nav = visible.some(t => t.id === openId) ? visible : ordered;
  const idx = nav.findIndex(t => t.id === openId);
  const topic = idx >= 0 ? nav[idx] : null;

  const detail = topic && (
    <div className="km-lesson__body km-grammar__topic">
      <GrammarTopic topic={topic} index={idx} total={nav.length}
        backHref="/grammar" backLabel="Уся граматика" topicHref={(t) => `/grammar/${t.id}`}
        prev={nav[idx - 1]} next={nav[idx + 1]} lessonLinks />
    </div>
  );

  const list = (
    <div className="km-lessons">
      <header className="km-lessons__head">
        <h1 className="km-h1">Граматика</h1>
        <label className="km-search">
          <Icon name="search" size={18} />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Пошук: を, から, «хочу»…" aria-label="Пошук у граматиці" />
        </label>
        <div className="km-chips-scroll" role="group" aria-label="Категорія">
          {[{ id: 'all', title: 'Усі' }, ...categories].map(c => (
            <button key={c.id} aria-pressed={cat === c.id} className={`km-chip-btn ${cat === c.id ? 'is-on' : ''}`}
              onClick={() => setCat(c.id)}>{c.title}</button>
          ))}
        </div>
      </header>
      <div className="km-lessons__body">
        {groups.length === 0 && <div className="km-empty"><p>Нічого не знайдено.</p></div>}
        {groups.map(g => (
          <section key={g.key} className="km-gsection">
            <h2 className="km-label km-gsection__title">{g.title}</h2>
            <ul className={wide ? 'km-list km-list--nav' : 'km-list'}>
              {g.items.map(t => (
                <li key={t.id}>
                  <a className={`km-lrow km-lrow--topic ${t.id === openId && wide ? 'is-active' : ''}`}
                    href={href(`/grammar/${t.id}`)} aria-current={t.id === openId && wide ? 'true' : undefined}>
                    <span className="km-lrow__text">
                      <span className="km-lrow__title font-jp">{t.pattern}</span>
                      <span className="km-lrow__meta">{t.title}</span>
                      {t.lessons?.length > 1 && <span className="km-topic__note">Уроки {t.lessons.join(', ')}</span>}
                    </span>
                    {!wide && <Icon name="chevron" size={18} className="km-muted-icon" />}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );

  if (!wide) return topicId ? (detail || <div className="km-empty km-empty--page"><p>Такої теми немає.</p><a className="km-btn km-btn--dark" href={href('/grammar')}>Уся граматика</a></div>) : list;

  return (
    <div className="km-split">
      <div className="km-split__list">{list}</div>
      <div className="km-split__detail" key={openId || 'none'}>{detail || <div className="km-empty km-empty--page"><p>Оберіть тему ліворуч.</p></div>}</div>
    </div>
  );
}
