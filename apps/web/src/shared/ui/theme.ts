import { createTheme } from '@mui/material/styles';

const sans = '"Instrument Sans", "Avenir Next", "Segoe UI", sans-serif';

const ink = '#1c1917';
const coral = '#ff5a36';
const page = '#faf8f5';
const paper = 'rgba(255, 255, 255, 0.9)';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: coral,
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#8a7f76',
      contrastText: '#ffffff',
    },
    background: {
      default: page,
      paper,
    },
    text: {
      primary: ink,
      secondary: '#6f675f',
    },
    divider: 'rgba(28, 25, 23, 0.08)',
  },
  shape: {
    borderRadius: 20,
  },
  typography: {
    fontFamily: sans,
    h1: { fontWeight: 650, letterSpacing: '-0.04em' },
    h2: { fontWeight: 650, letterSpacing: '-0.035em' },
    h3: { fontWeight: 650, letterSpacing: '-0.03em' },
    h4: {
      fontWeight: 650,
      letterSpacing: '-0.03em',
      lineHeight: 1.1,
    },
    h5: {
      fontWeight: 650,
      letterSpacing: '-0.03em',
      fontSize: '1.35rem',
      lineHeight: 1.2,
    },
    h6: {
      fontWeight: 650,
      letterSpacing: '-0.02em',
      fontSize: '1.15rem',
    },
    button: { fontWeight: 600, letterSpacing: '-0.01em' },
    overline: {
      fontWeight: 600,
      letterSpacing: '0.16em',
      fontSize: '0.72rem',
    },
    body1: { lineHeight: 1.6 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: page,
          backgroundImage: 'url(/images/heart_bg.svg)',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: '0 50px',
          backgroundSize: 'auto 110vh',
          backgroundAttachment: 'fixed',
          color: ink,
          WebkitFontSmoothing: 'antialiased',
        },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDuration: '0.01ms !important',
            animationIterationCount: '1 !important',
            transitionDuration: '0.01ms !important',
            scrollBehavior: 'auto !important',
          },
        },
        '.Toastify__toast-container.Toastify__toast-container--top-right': {
          top: 'calc(var(--shell-header-height, 76px) + 12px)',
          right: 'max(12px, env(safe-area-inset-right))',
          left: 'auto',
          width: 'max-content',
          maxWidth: 'calc(100vw - 24px)',
          zIndex: 1000,
          transform: 'translate3d(0, 0, 1000px)',
          WebkitTransform: 'translate3d(0, 0, 1000px)',
        },
        '@media only screen and (max-width: 480px)': {
          '.Toastify__toast-container.Toastify__toast-container--top-right .Toastify__toast':
            {
              width: 'min(320px, calc(100vw - 24px))',
              marginBottom: '1rem',
            },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: 'rgba(250, 248, 245, 0.92)',
          color: ink,
          borderBottom: '1px solid rgba(28, 25, 23, 0.08)',
          boxShadow: 'none',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 36,
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 999,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 999,
          paddingInline: 18,
          boxShadow: 'none',
        },
        contained: {
          backgroundColor: coral,
          color: '#ffffff',
          boxShadow: 'none',
          '&:hover': {
            backgroundColor: '#e64e2d',
            boxShadow: 'none',
          },
          '&.Mui-disabled': {
            backgroundColor: 'rgba(28, 25, 23, 0.08)',
            color: 'rgba(28, 25, 23, 0.38)',
          },
        },
        outlined: {
          borderColor: 'rgba(28, 25, 23, 0.16)',
          '&:hover': {
            borderColor: coral,
            backgroundColor: 'rgba(255, 90, 54, 0.06)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundColor: paper,
          backgroundImage: 'none',
          backdropFilter: 'blur(4px)',
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: paper,
          backgroundImage: 'none',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(28, 25, 23, 0.08)',
          borderRadius: 28,
          boxShadow: '0 16px 40px rgba(28, 25, 23, 0.08)',
        },
      },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(28, 25, 23, 0.28)',
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          backgroundColor: '#ffffff',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: 'rgba(28, 25, 23, 0.14)',
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: 'rgba(255, 90, 54, 0.55)',
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: coral,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontWeight: 600,
        },
        outlined: {
          borderColor: 'rgba(28, 25, 23, 0.14)',
        },
      },
    },
  },
});
