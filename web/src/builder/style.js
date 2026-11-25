export const brand = {
  navy: '#0b1b3b',
  navyHeader: '#0f2147',
  blue: '#0b5fe8',
  blueDark: '#0a45c9',
  blueSoft: '#e8f0fe',
  green: '#2e9e44',
  orange: '#d97b00',
  purple: '#7e57c2',
  teal: '#0097a7',
  red: '#e53935',
  pageBackground: '#eef3fb',
  muted: '#5b6b86',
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

export const blueGradient = `linear-gradient(135deg, ${brand.blue}, ${brand.blueDark})`;

// Colores para TEXTO e iconos sobre fondo claro u oscuro con contraste WCAG AA
// (4.5:1 texto normal, 3:1 texto grande e iconos). Los de arriba son para graficos.
const textColors = {
  light: {
    navy: '#0b1b3b',
    blue: '#0b5fe8',
    green: '#1b7f3a',
    orange: '#a85d00',
    red: '#c62828',
    muted: '#5b6b86',
  },
  dark: {
    navy: '#e3e9f5',
    blue: '#90caf9',
    green: '#81c784',
    orange: '#ffb74d',
    red: '#ef9a9a',
    muted: '#b0bccf',
  },
};

export const textColor = (theme, key) =>
  textColors[theme.palette.mode === 'dark' ? 'dark' : 'light'][key];
