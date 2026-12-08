import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createThemeProvider } from '../../factories/createThemeProvider'
import { createEmotion } from '../../core'
import { useThemeMode } from '../useThemeMode'
import type { ThemeModeContext } from '../../context'

const emotion = createEmotion()
const ThemeProvider = createThemeProvider(emotion)

describe('useThemeMode', () => {
  it('should return theme mode state', () => {
    let modeResult!: ThemeModeContext
    const Consumer = defineComponent({
      setup() {
        modeResult = useThemeMode()
        return () => h('div')
      },
    })
    mount(ThemeProvider, {
      props: { themeMode: 'dark' },
      slots: { default: () => h(Consumer) },
    })
    expect(modeResult.themeMode.value).toBe('dark')
    expect(modeResult.appearance.value).toBe('dark')
    expect(modeResult.isDarkMode.value).toBe(true)
  })

  it('should be a static light mode outside ThemeProvider', () => {
    let mode!: ThemeModeContext
    const Consumer = defineComponent({
      setup() {
        mode = useThemeMode()
        return () => h('div')
      },
    })
    mount(Consumer)

    expect(mode.appearance.value).toBe('light')
    expect(mode.themeMode.value).toBe('light')
    expect(mode.isDarkMode.value).toBe(false)
    expect(mode.browserPrefers.value).toBe('light')

    // Setters are no-ops, as in upstream's default context value.
    mode.setAppearance('dark')
    mode.setThemeMode('dark')
    expect(mode.appearance.value).toBe('light')
    expect(mode.themeMode.value).toBe('light')
  })
})
