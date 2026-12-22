import { useInstall } from '../hooks/useAppHooks';
import { href } from '../lib/route';
import GlyphStyleSwitch from '../components/GlyphStyleSwitch';
import Icon from '../components/ui/Icon';

export default function SettingsScreen({ isKanjiMode, onToggleKanjiMode, onAddWord }) {
  const { installed, canPrompt, ios, install } = useInstall();

  return (
    <div className="km-page km-settings">
      <header className="km-page__head km-row">
        <a className="km-icon-btn km-hide-wide" href={href('/lessons')} aria-label="Назад до уроків"><Icon name="back" /></a>
        <h1 className="km-h1">Налаштування</h1>
      </header>

      <section className="km-section">
        <h2 className="km-label">ВІДОБРАЖЕННЯ</h2>
        <div className="km-card">
          <div className="km-setting km-setting--col">
            <span>Шрифт великих ієрогліфів (картки, тест, канджі)</span>
            <GlyphStyleSwitch />
          </div>
          <button role="switch" aria-checked={isKanjiMode} className="km-switch-row" onClick={() => onToggleKanjiMode(!isKanjiMode)}>
            <span>Показувати канджі (інакше лише кана)</span>
            <span className={`km-switch ${isKanjiMode ? 'is-on' : ''}`} aria-hidden="true"><span /></span>
          </button>
        </div>
      </section>

      <section className="km-section">
        <h2 className="km-label">ЗАСТОСУНОК</h2>
        <div className="km-card km-card--pad km-stack">
          {installed ? (
            <p>Застосунок встановлено на цьому пристрої — він працює й без інтернету.</p>
          ) : canPrompt ? (
            <>
              <p>Встановіть Kotoba Master як застосунок: окрема іконка, повний екран, робота офлайн.</p>
              <button className="km-btn km-btn--blue" onClick={install}><Icon name="install" size={18} />Встановити застосунок</button>
            </>
          ) : ios ? (
            <p>На iPhone та iPad: у Safari натисніть «Поділитися», а потім «На початковий екран».</p>
          ) : (
            <p>Щоб встановити, відкрийте сайт у Chrome, Edge або Safari й оберіть «Встановити застосунок» / «Додати на головний екран».</p>
          )}
        </div>
      </section>

      <section className="km-section">
        <h2 className="km-label">МОЇ СЛОВА</h2>
        <div className="km-card km-card--pad km-stack">
          <p>Власні слова з’являються в «Уроки → Мої слова». Експорт та імпорт словника — у розділі «Словник».</p>
          <div className="km-row km-row--wrap">
            <button className="km-btn km-btn--dark" onClick={onAddWord}><Icon name="plus" size={18} />Додати слово</button>
            <a className="km-btn km-btn--outline" href={href('/dictionary')}>Відкрити словник</a>
          </div>
        </div>
      </section>
    </div>
  );
}
