import { createTheme } from '@mui/material'

const sharedPalette = {
  primary: {
    main: '#FF6D00',
    light: '#FF9E40',
    dark: '#C43E00',
  },
  secondary: {
    main: '#7C4DFF',
  },
}

const darkPalette = {
  ...sharedPalette,
  mode: 'dark',
  background: {
    default: '#121212',
    paper: '#1E1E1E',
  },
}

const lightPalette = {
  ...sharedPalette,
  mode: 'light',
  background: {
    default: '#F5F5F5',
    paper: '#FFFFFF',
  },
}

export const createAppTheme = (mode) =>
  createTheme({
    palette: mode === 'dark' ? darkPalette : lightPalette,
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h1: { fontWeight: 700 },
      h2: { fontWeight: 700 },
      h3: { fontWeight: 600 },
      h4: { fontWeight: 600 },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 600 },
    },
    shape: {
      borderRadius: 12,
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 8,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            backgroundImage: 'none',
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 500,
          },
        },
      },
    },
  })
