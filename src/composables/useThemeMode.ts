import type { ContextKeys, ThemeModeContext } from '../context'
import { makeUseThemeContext } from './useThemeContext'

export function makeUseThemeMode(keys?: ContextKeys) {
  const { useThemeModeContext } = makeUseThemeContext(keys)
  /** Without a `<ThemeProvider>` this is a static light mode with no-op setters. */
  return function useThemeMode(): ThemeModeContext {
    return useThemeModeContext()
  }
}

export const useThemeMode = makeUseThemeMode()
