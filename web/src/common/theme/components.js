export default {
  MuiUseMediaQuery: {
    defaultProps: {
      noSsr: true,
    },
  },
  MuiOutlinedInput: {
    styleOverrides: {
      root: ({ theme }) => ({
        backgroundColor: theme.palette.background.default,
      }),
    },
  },
  // Foco visible al navegar con teclado (Tab): contorno de 2 px alrededor del control.
  MuiButtonBase: {
    styleOverrides: {
      root: {
        '&.Mui-focusVisible': {
          outline: '2px solid currentColor',
          outlineOffset: 2,
        },
      },
    },
  },
  MuiButton: {
    styleOverrides: {
      sizeMedium: {
        height: '40px',
      },
      contained: ({ theme, ownerState }) => ({
        '&.Mui-focusVisible': {
          outlineColor: theme.palette[ownerState.color]?.main || theme.palette.primary.main,
        },
      }),
    },
  },
  MuiFab: {
    styleOverrides: {
      root: ({ theme, ownerState }) => ({
        '&.Mui-focusVisible': {
          outlineColor: theme.palette[ownerState.color]?.main || theme.palette.text.primary,
        },
      }),
    },
  },
  MuiFormControl: {
    defaultProps: {
      size: 'small',
    },
  },
  MuiSnackbar: {
    defaultProps: {
      anchorOrigin: {
        vertical: 'bottom',
        horizontal: 'center',
      },
    },
  },
  MuiTooltip: {
    defaultProps: {
      enterDelay: 500,
      enterNextDelay: 500,
    },
  },
  MuiTableCell: {
    styleOverrides: {
      root: ({ theme }) => ({
        fontVariantNumeric: 'tabular-nums',
        '@media print': {
          color: theme.palette.alwaysDark.main,
        },
      }),
    },
  },
};
