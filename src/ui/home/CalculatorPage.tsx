/** The score calculator as a page of its own. Its ✕ leads to the game. */
import { Box } from '@mui/material';
import { pagePath } from '../../../site/pages';
import { AppContext, useApp } from '../AppContext';
import { useT } from '../i18n';
import { PanelInPage } from '../kit/panel';
import { Scenery } from '../kit/scenery';
import { CalculatorPanel } from './CalculatorPanel';

export function CalculatorPage() {
  const app = useApp();
  const { lang } = useT();
  const close = () => location.assign(`./${pagePath('home', lang)}`);
  return (
    <Box component="main" data-testid="calculator-page" sx={{ position: 'relative', height: '100svh', overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
      <Scenery character={app.settings.avatar} focus={{ x: 0.5, y: 0.45 }} petals={false} />
      <Box sx={{ position: 'relative' }}>
        <PanelInPage value>
          <AppContext value={{ ...app, close }}>
            <CalculatorPanel />
          </AppContext>
        </PanelInPage>
      </Box>
    </Box>
  );
}
