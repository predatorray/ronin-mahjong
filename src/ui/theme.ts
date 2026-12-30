import { createTheme } from '@mui/material/styles';
import '@fontsource-variable/nunito/wght.css';
import { BLUSH, CREAM, JADE, PLUM, PLUM_SOFT, ROSE } from './kit/colors';

/** A rounded font where there is one: Nunito for Latin, the system's round gothic for Japanese. */
export const FONT =
  "'Nunito Variable', ui-rounded, 'Hiragino Maru Gothic ProN', 'BIZ UDPGothic', 'PingFang SC', 'PingFang TC', 'Hiragino Sans', 'Yu Gothic UI', 'Microsoft YaHei UI', 'Noto Sans CJK JP', system-ui, sans-serif";

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: ROSE },
    secondary: { main: '#8a58e0' },
    background: { default: BLUSH, paper: CREAM },
    text: { primary: PLUM, secondary: PLUM_SOFT },
    success: { main: JADE },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: FONT,
    h1: { fontWeight: 800 },
    h2: { fontWeight: 800 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // a page like an app: no bounce at the edges, no grey flash on a tap
        body: { overscrollBehavior: 'none', WebkitTapHighlightColor: 'transparent' },
      },
    },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
  },
});
