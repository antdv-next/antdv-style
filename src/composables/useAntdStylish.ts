import { computed, type ComputedRef } from 'vue'
import type { ContextKeys } from '../context'
import type { EmotionInstance } from '../core'
import type { FullStylish } from '../types'
import { makeUseThemeContext, type ThemeFallbackDefaults } from './useThemeContext'

export function makeUseAntdStylish(
  keys?: ContextKeys,
  defaultEmotion?: EmotionInstance,
  defaults?: ThemeFallbackDefaults,
) {
  const { useThemeContext } = makeUseThemeContext(keys, defaultEmotion, defaults)
  return function useAntdStylish(): ComputedRef<FullStylish> {
    const ctx = useThemeContext()
    return computed(() => ctx.theme.value.stylish)
  }
}

export const useAntdStylish = makeUseAntdStylish()
