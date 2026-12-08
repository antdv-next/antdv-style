import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, type ComputedRef } from 'vue'
import { createThemeProvider } from '../../factories/createThemeProvider'
import { createEmotion } from '../../core'
import { useAntdStylish } from '../useAntdStylish'
import type { FullStylish } from '../../types'

const emotion = createEmotion()
const ThemeProvider = createThemeProvider(emotion)

describe('useAntdStylish', () => {
  it('should return built-in antd stylish presets', () => {
    let result!: ComputedRef<FullStylish>
    const Consumer = defineComponent({
      setup() {
        result = useAntdStylish()
        return () => h('div')
      },
    })

    mount(ThemeProvider, {
      slots: { default: () => h(Consumer) },
    })

    expect(result.value.buttonDefaultHover).toEqual(expect.any(String))
  })

  it('should return stylish from ThemeProvider stylish prop', () => {
    let result!: ComputedRef<FullStylish>
    const Consumer = defineComponent({
      setup() {
        result = useAntdStylish()
        return () => h('div')
      },
    })

    mount(ThemeProvider, {
      props: { stylish: { card: 'card-class' } },
      slots: { default: () => h(Consumer) },
    })

    expect((result.value as FullStylish & { card: string }).card).toBe('card-class')
  })

  it('should provide the antd stylish presets outside ThemeProvider', () => {
    let stylish!: ComputedRef<FullStylish>
    const Consumer = defineComponent({
      setup() {
        stylish = useAntdStylish()
        return () => h('div')
      },
    })
    mount(Consumer)

    expect(stylish.value.buttonDefaultHover).toMatch(/^acss-/)
  })
})
