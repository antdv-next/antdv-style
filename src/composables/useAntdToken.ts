import type { ComputedRef } from 'vue'
import type { ContextKeys } from '../context'
import type { EmotionInstance } from '../core'
import type { AntdToken } from '../types'
import { makeUseThemeContext, type ThemeFallbackDefaults } from './useThemeContext'

export function makeUseAntdToken(
  keys?: ContextKeys,
  defaultEmotion?: EmotionInstance,
  defaults?: ThemeFallbackDefaults,
) {
  const { useThemeContext } = makeUseThemeContext(keys, defaultEmotion, defaults)
  return function useAntdToken(): ComputedRef<AntdToken> {
    return useThemeContext().antdToken
  }
}

export const useAntdToken = makeUseAntdToken()
