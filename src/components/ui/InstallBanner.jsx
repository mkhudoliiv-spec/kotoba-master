import { useInstall, usePersistentState } from '../../hooks/useAppHooks';
import Icon from './Icon';

/** Dismissible "install the app" hint; shown only where installing is possible */
export default function InstallBanner() {
  const { installed, canPrompt, ios, install } = useInstall();
  const [dismissed, setDismissed] = usePersistentState('kotoba_install_dismissed', false);
  if (installed || dismissed || (!canPrompt && !ios)) return null;

  return (
    <div className="km-install" role="region" aria-label="Встановлення застосунку">
      <Icon name="install" size={20} />
      <span className="km-install__text">
        {ios ? <>Встановіть застосунок: «Поділитися» → «На початковий екран»</> : 'Встановіть застосунок — працює офлайн'}
      </span>
      {canPrompt && <button className="km-btn km-btn--blue km-btn--sm" onClick={install}>Встановити</button>}
      <button className="km-icon-btn km-icon-btn--plain" onClick={() => setDismissed(true)} aria-label="Сховати підказку">
        <Icon name="close" size={16} strokeWidth={2.4} />
      </button>
    </div>
  );
}
