import { useMemo } from 'react';
import { createTheme } from '@mui/material/styles';
import palette from './palette';
import dimensions from './dimensions';
import components from './components';

export default (server, darkMode, direction) =>
  useMemo(
    () =>
      createTheme({
        typography: {
          fontFamily: 'Roboto,Segoe UI,Helvetica Neue,Arial,sans-serif',
        },
        palette: palette(server, darkMode),
        // Esquinas redondeadas al estilo de las tarjetas Roadsafe.
        shape: { borderRadius: 10 },
        direction,
        dimensions,
        components,
      }),
    [server, darkMode, direction],
  );
