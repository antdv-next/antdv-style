import type { ComputedRef } from 'vue'
import type { ContextKeys } from '../context'
import type { EmotionInstance } from '../core'
import type { Theme } from '../types'
import { makeUseThemeContext, type ThemeFallbackDefaults } from './useThemeContext'

export function makeUseTheme(
  keys?: ContextKeys,
  defaultEmotion?: EmotionInstance,
  defaults?: ThemeFallbackDefaults,
) {
  const { useThemeContext } = makeUseThemeContext(keys, defaultEmotion, defaults)
  /** Without a `<ThemeProvider>` this resolves to the antdv-next theme of the nearest ConfigProvider. */
  return function useTheme(): ComputedRef<Theme> {
    return useThemeContext().theme
  }
}

export const useTheme = makeUseTheme()
