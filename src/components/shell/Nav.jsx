import Icon, { GlyphIcon } from '../ui/Icon';
import { href } from '../../lib/route';

const SECTIONS = [
  { id: 'lessons', to: '/lessons', label: 'Уроки', icon: <Icon name="lessons" size={22} /> },
  { id: 'practice', to: '/practice', label: 'Практика', icon: <Icon name="practice" size={22} /> },
  { id: 'grammar', to: '/grammar', label: 'Граматика', icon: <GlyphIcon char="文" /> },
  { id: 'dictionary', to: '/dictionary', label: 'Словник', icon: <Icon name="dictionary" size={22} /> },
  { id: 'kana', to: '/kana', label: 'Абетки', icon: <GlyphIcon char="あ" /> },
  { id: 'kanji', to: '/kanji', label: 'Канджі', icon: <GlyphIcon char="漢" /> },
];

/**
 * One navigation, three looks (CSS): bottom tab bar on phones,
 * an icon rail on tablets, a labelled sidebar on desktops.
 */
export default function Nav({ active }) {
  return (
    <nav className="km-nav" aria-label="Розділи">
      <a className="km-nav__brand" href={href('/lessons')} aria-label="Kotoba Master — уроки">
        <span className="km-logo font-jp" aria-hidden="true">言</span>
        <span className="km-nav__brand-name">Kotoba Master</span>
      </a>
      <ul className="km-nav__list">
        {SECTIONS.map(s => (
          <li key={s.id}>
            <a className={`km-nav__item ${active === s.id ? 'is-active' : ''}`} href={href(s.to)}
              aria-current={active === s.id ? 'page' : undefined}>
              {s.icon}
              <span className="km-nav__label">{s.label}</span>
            </a>
          </li>
        ))}
      </ul>
      <a className={`km-nav__item km-nav__settings ${active === 'settings' ? 'is-active' : ''}`}
        href={href('/settings')} aria-current={active === 'settings' ? 'page' : undefined}>
        <Icon name="settings" size={22} />
        <span className="km-nav__label">Налаштування</span>
      </a>
    </nav>
  );
}
