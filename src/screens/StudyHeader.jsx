import { href } from '../lib/route';
import Icon from '../components/ui/Icon';

/** Top bar of every study screen: Завершити · scope · counter · progress */
export default function StudyHeader({ back, scope, mode, pos, total, pct, accent }) {
  return (
    <header className="km-study__head">
      <div className="km-study__bar">
        <a className="km-btn km-btn--outline km-btn--sm km-study__close" href={href(back)} aria-label="Завершити">
          <Icon name="close" size={16} strokeWidth={2.4} /><span className="km-study__close-label">Завершити</span>
        </a>
        <span className="km-study__scope"><b>{scope}</b> <span className="km-muted">· {mode}</span></span>
        {total ? <span className="km-study__count">{pos} / {total}</span> : null}
      </div>
      {total ? (
        <div className="km-progress" role="progressbar" aria-label="Прогрес" aria-valuemin={0} aria-valuemax={total} aria-valuenow={pos}>
          <span style={{ width: `${pct}%`, background: accent ? 'var(--km-accent)' : undefined }} />
        </div>
      ) : null}
    </header>
  );
}
