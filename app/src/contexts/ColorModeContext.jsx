import { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react'
import { ThemeProvider, CssBaseline, useMediaQuery } from '@mui/material'
import { createAppTheme } from '../utils/theme.js'

const ColorModeContext = createContext(null)

export const useColorMode = () => {
  const context = useContext(ColorModeContext)
  if (!context) throw new Error('useColorMode must be used within ColorModeProvider')
  return context
}

export const ColorModeProvider = ({ children }) => {
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const [mode, setMode] = useState(prefersDark ? 'dark' : 'light')

  useEffect(() => {
    setMode(prefersDark ? 'dark' : 'light')
  }, [prefersDark])

  const toggleColorMode = useCallback(() => {
    setMode((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const theme = useMemo(() => createAppTheme(mode), [mode])

  const value = useMemo(() => ({ mode, toggleColorMode }), [mode, toggleColorMode])

  return (
    <ColorModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  )
}
