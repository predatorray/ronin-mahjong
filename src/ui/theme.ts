import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#e0475a' },
    secondary: { main: '#e0b45a' },
    background: { default: '#14122a', paper: '#1f1c3a' },
    success: { main: '#3fbf7f' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif",
    h1: { fontWeight: 800 },
    h2: { fontWeight: 800 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
  },
});

/** Felt colour of the table */
export const FELT = 'radial-gradient(circle at 50% 45%, #1f6b52 0%, #145240 55%, #0d3a2e 100%)';
