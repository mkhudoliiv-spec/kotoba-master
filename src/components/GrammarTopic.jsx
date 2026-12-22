import { href } from '../lib/route';
import { Block } from './Grammar';
import Icon from './ui/Icon';

/**
 * One grammar topic: pattern, title, summary, all blocks and prev/next.
 * Used inside a lesson (#/lesson/21/grammar/<id>) and in «Граматика» (#/grammar/<id>).
 */
export default function GrammarTopic({ topic, index, total, backHref, backLabel, topicHref, prev, next, lessonLinks = false, note }) {
  const lessons = topic.lessons || [];
  return (
    <section className="km-gtopic">
      <div className="km-row km-row--between">
        <a className="km-back" href={href(backHref)}><Icon name="back" />{backLabel}</a>
        <span className="km-muted">Тема {index + 1} з {total}</span>
      </div>
      <header>
        {lessonLinks && lessons.length > 0 && (
          <div className="km-row km-row--wrap km-gtopic__lessons">
            {lessons.map(n => (
              <a key={n} className="km-chip km-chip--link" href={href(`/lesson/${n}`)}>Урок {n}</a>
            ))}
          </div>
        )}
        <div className="km-gtopic__pattern font-jp">{topic.pattern}</div>
        <h2 className="km-gtopic__title">{topic.title}</h2>
        {note && <div className="km-topic__note">{note}</div>}
      </header>
      <p className="km-gtopic__summary">{topic.summary}</p>
      <div className="km-gtopic__body">
        {topic.blocks.map((b, i) => <Block key={i} block={b} />)}
      </div>
      <nav className="km-pager" aria-label="Теми">
        {prev
          ? <a className="km-pager__btn" href={href(topicHref(prev))}><span>← Попередня</span><b className="font-jp">{prev.pattern}</b></a>
          : <span className="km-pager__btn is-disabled" aria-disabled="true"><span>← Попередня</span><b>—</b></span>}
        {next
          ? <a className="km-pager__btn km-pager__btn--next" href={href(topicHref(next))}><span>Наступна →</span><b className="font-jp">{next.pattern}</b></a>
          : <span className="km-pager__btn km-pager__btn--next is-disabled" aria-disabled="true"><span>Наступна →</span><b>—</b></span>}
      </nav>
    </section>
  );
}
