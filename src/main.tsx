import { createRoot } from 'react-dom/client';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from './ui/theme';
import { App } from './ui/App';
import { watchInstall } from './ui/pwa/install';
import { keepOffline } from './ui/pwa/offline';

watchInstall();
keepOffline();

// No StrictMode: its double-mounted effects would open two WebRTC peers with the same room id.
createRoot(document.getElementById('root')!).render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <App />
  </ThemeProvider>,
);
