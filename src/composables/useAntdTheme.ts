import { computed, type ComputedRef } from 'vue'
import type { ContextKeys } from '../context'
import type { EmotionInstance } from '../core'
import type { AntdToken } from '../types'
import type { FullStylish } from '../types'
import { makeUseThemeContext, type ThemeFallbackDefaults } from './useThemeContext'

/**
 * AntdTheme matches upstream: token fields are spread at top level + stylish.
 * Upstream: `interface AntdTheme extends AntdToken { stylish: AntdStylish }`
 */
export type AntdTheme = AntdToken & {
  stylish: FullStylish
  cssVar: Record<string, string>
}

export function makeUseAntdTheme(
  keys?: ContextKeys,
  defaultEmotion?: EmotionInstance,
  defaults?: ThemeFallbackDefaults,
) {
  const { useThemeContext } = makeUseThemeContext(keys, defaultEmotion, defaults)

  return function useAntdTheme(): ComputedRef<AntdTheme> {
    const themeCtx = useThemeContext()

    return computed(() => ({
      ...themeCtx.antdToken.value,
      stylish: themeCtx.theme.value.stylish,
      cssVar: themeCtx.cssVar.value,
    }))
  }
}

export const useAntdTheme = makeUseAntdTheme()
