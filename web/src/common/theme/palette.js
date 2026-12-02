import { grey, green, indigo } from '@mui/material/colors';

const validatedColor = (color) => (/^#([0-9A-Fa-f]{3}){1,2}$/.test(color) ? color : null);

export default (server, darkMode) => ({
  mode: darkMode ? 'dark' : 'light',
  background: {
    default: darkMode ? grey[900] : grey[50],
  },
  primary: {
    main:
      validatedColor(server?.attributes?.colorPrimary) || (darkMode ? indigo[200] : indigo[900]),
  },
  secondary: {
    main:
      validatedColor(server?.attributes?.colorSecondary) || (darkMode ? green[200] : green[800]),
  },
  // Tonos de aviso e informacion mas oscuros en modo claro para que el texto
  // cumpla contraste WCAG AA (4.5:1) sobre blanco. En modo oscuro se usan los de MUI.
  ...(darkMode
    ? {}
    : {
        warning: { main: '#b35900' },
        info: { main: '#0277bd' },
      }),
  neutral: {
    main: darkMode ? grey[500] : grey[600],
  },
  geometry: {
    main: '#3bb2d0',
  },
  alwaysDark: {
    main: grey[900],
  },
});
