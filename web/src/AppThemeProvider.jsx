import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { ThemeProvider, useMediaQuery } from '@mui/material';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import { prefixer } from 'stylis';
import rtlPlugin from 'stylis-plugin-rtl';
import theme from './common/theme';
import { useLocalization } from './common/components/LocalizationProvider';
import { useAttributePreference } from './common/util/preferences';

const cache = {
  ltr: createCache({
    key: 'muiltr',
    stylisPlugins: [prefixer],
  }),
  rtl: createCache({
    key: 'muirtl',
    stylisPlugins: [prefixer, rtlPlugin],
  }),
};

const AppThemeProvider = ({ children }) => {
  const server = useSelector((state) => state.session.server);
  const { direction } = useLocalization();

  const preferDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
  const darkMode = useAttributePreference('darkMode', preferDarkMode);

  const themeInstance = theme(server, darkMode, direction);
  const barColor = themeInstance.palette.background.paper;

  // La barra de estado del celular toma el color de la parte de arriba de la pagina.
  // Si el usuario eligio modo claro u oscuro a mano, se ajusta a esa eleccion.
  useEffect(() => {
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', barColor);
    });
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
  }, [barColor, darkMode]);

  return (
    <CacheProvider value={cache[direction]}>
      <ThemeProvider theme={themeInstance}>{children}</ThemeProvider>
    </CacheProvider>
  );
};

export default AppThemeProvider;
