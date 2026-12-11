import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#e0b15a',
    },
    secondary: {
      main: '#8fd0a8',
    },
    background: {
      default: '#0d1f16',
      paper: '#173126',
    },
    text: {
      primary: '#f6f1e7',
      secondary: '#c5d4cb',
    },
  },
  shape: {
    borderRadius: 14,
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: '#0a1811',
          borderBottom: '1px solid rgba(224, 177, 90, 0.35)',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 48,
          textTransform: 'none',
          fontWeight: 650,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
  },
});
