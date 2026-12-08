import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { ConfigProvider } from 'antdv-next'
import { defineComponent, h, type ComputedRef } from 'vue'
import { createThemeProvider } from '../../factories/createThemeProvider'
import { createEmotion } from '../../core'
import { useTheme } from '../useTheme'
import type { Theme } from '../../types'

const emotion = createEmotion()
const ThemeProvider = createThemeProvider(emotion)

describe('useTheme', () => {
  it('should return theme token object', () => {
    let themeResult!: ComputedRef<Theme>
    const Consumer = defineComponent({
      setup() {
        themeResult = useTheme()
        return () => h('div')
      },
    })
    mount(ThemeProvider, {
      props: { customToken: { brandColor: '#ff0' } },
      slots: { default: () => h(Consumer) },
    })
    expect(themeResult.value.brandColor).toBe('#ff0')
  })

  it('should fall back to the antdv-next theme outside ThemeProvider', () => {
    let theme!: ComputedRef<Theme>
    const Consumer = defineComponent({
      setup() {
        theme = useTheme()
        return () => h('div')
      },
    })
    mount(Consumer)

    expect(theme.value.appearance).toBe('light')
    expect(theme.value.isDarkMode).toBe(false)
    expect(theme.value.themeMode).toBe('light')
    expect(theme.value.prefixCls).toBe('ant')
    expect(theme.value.iconPrefixCls).toBe('anticon')
    expect(typeof theme.value.stylish.buttonDefaultHover).toBe('string')
  })

  it('should read prefixes from ConfigProvider outside ThemeProvider', () => {
    let theme!: ComputedRef<Theme>
    const Consumer = defineComponent({
      setup() {
        theme = useTheme()
        return () => h('div')
      },
    })
    mount(() => h(ConfigProvider, { prefixCls: 'cp', iconPrefixCls: 'cpicon' }, () => h(Consumer)))

    expect(theme.value.prefixCls).toBe('cp')
    expect(theme.value.iconPrefixCls).toBe('cpicon')
  })
})
