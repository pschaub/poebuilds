import './styles/fonts.css';
import './styles/main.css';
import { render } from 'preact';
import { App } from './app';
import { hasStyle, loadCore } from './data/store';
import { t } from './i18n';
import { startRouter } from './router';

const root = document.getElementById('app')!;

try {
  await loadCore();
  startRouter(hasStyle);
  render(<App />, root);
} catch (error) {
  console.error(error);
  render(
    <main class="page empty">
      <h1>{t('Die Übersicht konnte nicht geladen werden', 'Could not load the guide')}</h1>
      <p>{t('Prüfe deine Verbindung und versuche es noch einmal.', 'Check your connection and try again.')}</p>
      <button type="button" class="button primary" onClick={() => location.reload()}>{t('Neu laden', 'Reload')}</button>
    </main>,
    root,
  );
}
