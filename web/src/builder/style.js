export const brand = {
  // Colores Roadsafe. Los nombres "blue" se mantienen por compatibilidad:
  // hoy son el turquesa de la marca (intenso, para que se lea sobre blanco).
  navy: '#1A1E24',
  navyHeader: '#242A33',
  bone: '#F2F2ED',
  blue: '#2A9D9A',
  blueDark: '#1F7A78',
  blueSoft: '#E2F4F3',
  green: '#3A9E4C',
  orange: '#d97b00',
  purple: '#7e57c2',
  teal: '#3b6fb6',
  red: '#e53935',
  pageBackground: '#F4F5F1',
  muted: '#5C6370',
  up: '#1b7f3a',
  down: '#d32f2f',
};

export const chartColors = [
  brand.blue,
  brand.green,
  brand.orange,
  brand.purple,
  brand.teal,
  brand.red,
];

// Botones y avatares con texto blanco: turquesa y verde profundos (AA con blanco).
export const blueGradient = `linear-gradient(135deg, ${brand.blueDark}, #1E7A33)`;

// Elemento seleccionado en las barras laterales: colores del logo con texto azul noche.
export const brandGradient = 'linear-gradient(90deg, #77D4D2, #71D080)';

// Colores para TEXTO e iconos sobre fondo claro u oscuro con contraste WCAG AA
// (4.5:1 texto normal, 3:1 texto grande e iconos). Los de arriba son para graficos.
const textColors = {
  light: {
    navy: '#1A1E24',
    blue: '#1F7A78',
    green: '#1E7A33',
    orange: '#a85d00',
    red: '#c62828',
    muted: '#5C6370',
  },
  dark: {
    navy: '#F2F2ED',
    blue: '#77D4D2',
    green: '#71D080',
    orange: '#ffb74d',
    red: '#ef9a9a',
    muted: '#AEB8C6',
  },
};

export const textColor = (theme, key) =>
  textColors[theme.palette.mode === 'dark' ? 'dark' : 'light'][key];
