import { grey } from '@mui/material/colors';

const validatedColor = (color) => (/^#([0-9A-Fa-f]{3}){1,2}$/.test(color) ? color : null);

// Colores Roadsafe (logo): azul noche #1A1E24, turquesa #77D4D2, verde #71D080,
// blanco hueso #F2F2ED. El turquesa y el verde claros solo cumplen contraste AA
// sobre fondo oscuro, asi que en modo claro se usan tonos mas profundos
// (#1F7A78 = 5,1:1 y #1E7A33 = 5,4:1 sobre blanco).
const roadsafe = {
  night: '#1A1E24',
  nightPaper: '#232831',
  bone: '#F2F2ED',
  turquoise: '#77D4D2',
  green: '#71D080',
  turquoiseDeep: '#1F7A78',
  greenDeep: '#1E7A33',
  page: '#F4F5F1',
};

export default (server, darkMode) => ({
  mode: darkMode ? 'dark' : 'light',
  background: darkMode
    ? { default: roadsafe.night, paper: roadsafe.nightPaper }
    : { default: roadsafe.page, paper: '#ffffff' },
  primary: {
    main:
      validatedColor(server?.attributes?.colorPrimary) ||
      (darkMode ? roadsafe.turquoise : roadsafe.night),
  },
  secondary: {
    main:
      validatedColor(server?.attributes?.colorSecondary) ||
      (darkMode ? roadsafe.green : roadsafe.turquoiseDeep),
  },
  // Tonos de aviso e informacion mas oscuros en modo claro para que el texto
  // cumpla contraste WCAG AA (4.5:1) sobre blanco. En modo oscuro se usan los de MUI.
  ...(darkMode
    ? {}
    : {
        success: { main: roadsafe.greenDeep },
        warning: { main: '#b35900' },
        info: { main: roadsafe.turquoiseDeep },
      }),
  neutral: {
    main: darkMode ? grey[500] : grey[600],
  },
  geometry: {
    main: '#3bb2d0',
  },
  alwaysDark: {
    main: roadsafe.night,
  },
});
