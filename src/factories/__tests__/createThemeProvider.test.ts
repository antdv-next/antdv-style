import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, inject, h, nextTick } from 'vue'
import { ConfigProvider } from 'antdv-next'
import { useConfig } from 'antdv-next/dist/config-provider/context'
import { createThemeProvider, type ThemeProviderProps } from '../createThemeProvider'
import { createCacheManager, createEmotion } from '../../core'
import { ThemeContextKey, ThemeModeKey, StyleEngineKey } from '../../context'
import type { Theme } from '../../types'
import type { ThemeModeContext } from '../../context'

const emotion = createEmotion()
const ThemeProvider = createThemeProvider(emotion)

const Consumer = defineComponent({
  setup() {
    const themeCtx = inject(ThemeContextKey)!
    const modeCtx = inject(ThemeModeKey)!
    const engine = inject(StyleEngineKey)!
    return { themeCtx, modeCtx, engine }
  },
  render() {
    return h('div', {
      'data-appearance': this.modeCtx.appearance.value,
      'data-dark': String(this.modeCtx.isDarkMode.value),
      'data-prefix': this.themeCtx.prefixCls.value,
      'data-has-css': String(typeof this.engine.css === 'function'),
    })
  },
})

describe('ThemeProvider', () => {
  it.each(['customStylish', 'stylish'] as const)('provides a callable css helper to %s factories across theme updates', async (prop) => {
    const engine = createEmotion({ key: 'stylish-helper', speedy: false })
    const Provider = createThemeProvider(engine)
    const manager = createCacheManager(engine)
    const factory: NonNullable<ThemeProviderProps['customStylish']> = ({ css, token }) => ({
      accent: css({ color: token.colorPrimary }),
    })
    const Child = defineComponent({
      setup() {
        const context = inject(ThemeContextKey)!
        return () => h('div', {
          class: (context.theme.value.stylish as Theme['stylish'] & { accent: string }).accent,
        })
      },
    })
    const wrapper = mount(Provider, {
      props: { [prop]: factory, theme: { token: { colorPrimary: 'red' } } },
      slots: { default: () => h(Child) },
    })
    try {
      const initial = wrapper.find('div').attributes('class')
      expect(initial).toMatch(/^stylish-helper-/)
      expect(manager.getStyles()).toContain(`.${initial}{color:red;}`)
      await wrapper.setProps({ theme: { token: { colorPrimary: 'blue' } } })
      const updated = wrapper.find('div').attributes('class')
      expect(updated).not.toBe(initial)
      expect(manager.getStyles()).toContain(`.${updated}{color:blue;}`)
    } finally {
      wrapper.unmount()
      engine.flush()
    }
  })

  const HashConsumer = defineComponent({
    setup() {
      const config = useConfig()
      return () => h('div', { 'data-hashed': String(config.value.theme?.hashed) })
    },
  })

  it('enables component hash isolation by default', () => {
    const wrapper = mount(ThemeProvider, { slots: { default: () => h(HashConsumer) } })
    expect(wrapper.find('div').attributes('data-hashed')).toBe('true')
    wrapper.unmount()
  })

  it('preserves an explicit hash opt-out and reactive changes', async () => {
    const wrapper = mount(ThemeProvider, {
      props: { theme: { hashed: false } },
      slots: { default: () => h(HashConsumer) },
    })
    expect(wrapper.find('div').attributes('data-hashed')).toBe('false')
    await wrapper.setProps({ theme: { hashed: true } })
    expect(wrapper.find('div').attributes('data-hashed')).toBe('true')
    await wrapper.setProps({ theme: {} })
    expect(wrapper.find('div').attributes('data-hashed')).toBe('true')
    wrapper.unmount()
  })

  it.each([true, false])('inherits ancestor hashed=%s unless locally overridden', async (hashed) => {
    const wrapper = mount(ConfigProvider, {
      props: { theme: { hashed } },
      slots: { default: () => h(ThemeProvider, null, { default: () => h(HashConsumer) }) },
    })
    expect(wrapper.find('div').attributes('data-hashed')).toBe(String(hashed))
    await wrapper.setProps({ theme: { hashed: !hashed } })
    expect(wrapper.find('div').attributes('data-hashed')).toBe(String(!hashed))
    wrapper.unmount()
    const overridden = mount(ConfigProvider, {
      props: { theme: { hashed } },
      slots: { default: () => h(ThemeProvider, { theme: { hashed: !hashed } }, {
        default: () => h(HashConsumer),
      }) },
    })
    expect(overridden.find('div').attributes('data-hashed')).toBe(String(!hashed))
    overridden.unmount()
  })

  it.each(['appearance', 'themeMode'] as const)('notifies controlled %s requests once without changing rejected state', async (property) => {
    let mode!: ThemeModeContext
    const callback = vi.fn()
    const Child = defineComponent({
      setup() {
        mode = inject(ThemeModeKey)!
        return () => h('div', mode.appearance.value)
      },
    })
    const wrapper = mount(ThemeProvider, {
      props: property === 'appearance'
        ? { appearance: 'light', onAppearanceChange: callback }
        : { themeMode: 'light', onThemeModeChange: callback },
      slots: { default: () => h(Child) },
    })
    const setter = property === 'appearance' ? mode.setAppearance : mode.setThemeMode
    setter('dark')
    await nextTick()
    expect(callback).toHaveBeenCalledExactlyOnceWith('dark')
    expect(wrapper.text()).toBe('light')
    await wrapper.setProps({ [property]: 'dark' })
    expect(wrapper.text()).toBe('dark')
    expect(callback).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ [property]: 'light' })
    expect(callback).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('re-renders its children when the slot content changes', async () => {
    const Parent = defineComponent({
      props: { label: { type: String, required: true } },
      setup(props) {
        return () => {
          // Built outside the slot, like a router or Inertia passing in the current page.
          const child = h('p', { class: 'label' }, props.label)
          return h(ThemeProvider, null, { default: () => child })
        }
      },
    })

    const wrapper = mount(Parent, { props: { label: 'first' } })
    expect(wrapper.find('.label').text()).toBe('first')

    await wrapper.setProps({ label: 'second' })
    await nextTick()

    expect(wrapper.find('.label').text()).toBe('second')
  })

  it('should provide default theme context', () => {
    const wrapper = mount(ThemeProvider, {
      slots: { default: () => h(Consumer) },
    })
    const consumer = wrapper.find('div')
    expect(consumer.attributes('data-appearance')).toBe('light')
    expect(consumer.attributes('data-dark')).toBe('false')
    expect(consumer.attributes('data-prefix')).toBe('ant')
    expect(consumer.attributes('data-has-css')).toBe('true')
  })

  it('should accept themeMode prop', () => {
    const wrapper = mount(ThemeProvider, {
      props: { themeMode: 'dark' },
      slots: { default: () => h(Consumer) },
    })
    const consumer = wrapper.find('div')
    expect(consumer.attributes('data-appearance')).toBe('dark')
    expect(consumer.attributes('data-dark')).toBe('true')
  })

  it('should accept prefixCls prop', () => {
    const wrapper = mount(ThemeProvider, {
      props: { prefixCls: 'my-app' },
      slots: { default: () => h(Consumer) },
    })
    expect(wrapper.find('div').attributes('data-prefix')).toBe('my-app')
  })

  it('should inherit prefixes from a parent ThemeProvider', () => {
    const PrefixConsumer = defineComponent({
      setup() {
        const themeCtx = inject(ThemeContextKey)!
        return () => h('div', {
          'data-prefix': themeCtx.prefixCls.value,
          'data-icon-prefix': themeCtx.iconPrefixCls.value,
        })
      },
    })

    const wrapper = mount(ThemeProvider, {
      props: { prefixCls: 'outer', iconPrefixCls: 'outer-icon' },
      slots: {
        default: () => h(ThemeProvider, null, {
          default: () => h(PrefixConsumer),
        }),
      },
    })

    expect(wrapper.find('div').attributes('data-prefix')).toBe('outer')
    expect(wrapper.find('div').attributes('data-icon-prefix')).toBe('outer-icon')
  })

  it('should inherit prefixes from antdv-next ConfigProvider', () => {
    const PrefixConsumer = defineComponent({
      setup() {
        const themeCtx = inject(ThemeContextKey)!
        return () => h('div', {
          'data-prefix': themeCtx.prefixCls.value,
          'data-icon-prefix': themeCtx.iconPrefixCls.value,
        })
      },
    })

    const wrapper = mount(ConfigProvider, {
      props: { prefixCls: 'host', iconPrefixCls: 'host-icon' },
      slots: {
        default: () => h(ThemeProvider, null, {
          default: () => h(PrefixConsumer),
        }),
      },
    })

    expect(wrapper.find('div').attributes('data-prefix')).toBe('host')
    expect(wrapper.find('div').attributes('data-icon-prefix')).toBe('host-icon')
  })

  it('should merge customToken into theme', () => {
    const TokenConsumer = defineComponent({
      setup() {
        const themeCtx = inject(ThemeContextKey)!
        return { themeCtx }
      },
      render() {
        return h('div', {
          'data-brand': (this.themeCtx.theme.value as Theme & { brandColor?: string }).brandColor ?? '',
        })
      },
    })

    const wrapper = mount(ThemeProvider, {
      props: { customToken: { brandColor: '#ff0000' } },
      slots: { default: () => h(TokenConsumer) },
    })
    expect(wrapper.find('div').attributes('data-brand')).toBe('#ff0000')
  })

  it('should inherit custom tokens that override built-in token names', () => {
    const TokenConsumer = defineComponent({
      setup() {
        const themeCtx = inject(ThemeContextKey)!
        return () => h('div', {
          'data-primary': themeCtx.theme.value.colorPrimary,
          'data-brand': (themeCtx.theme.value as Theme & { brandColor?: string }).brandColor,
        })
      },
    })

    const wrapper = mount(ThemeProvider, {
      props: { customToken: { colorPrimary: '#123456', brandColor: '#abcdef' } },
      slots: {
        default: () => h(ThemeProvider, null, {
          default: () => h(TokenConsumer),
        }),
      },
    })

    expect(wrapper.find('div').attributes('data-primary')).toBe('#123456')
    expect(wrapper.find('div').attributes('data-brand')).toBe('#abcdef')
  })

  it('should use controlled appearance prop over themeMode', () => {
    const wrapper = mount(ThemeProvider, {
      props: { themeMode: 'light', appearance: 'dark' },
      slots: { default: () => h(Consumer) },
    })
    expect(wrapper.find('div').attributes('data-appearance')).toBe('dark')
  })

  it('should fall back to themeMode after appearance becomes uncontrolled', async () => {
    const wrapper = mount(ThemeProvider, {
      props: { themeMode: 'light', appearance: 'dark' as string | undefined },
      slots: { default: () => h(Consumer) },
    })

    await wrapper.setProps({ appearance: undefined })
    await nextTick()

    expect(wrapper.find('div').attributes('data-appearance')).toBe('light')
  })

  it('should let a nested local themeMode override the parent appearance', () => {
    const wrapper = mount(ThemeProvider, {
      props: { themeMode: 'dark' },
      slots: {
        default: () => h(ThemeProvider, { themeMode: 'light' }, {
          default: () => h(Consumer),
        }),
      },
    })

    expect(wrapper.find('div').attributes('data-appearance')).toBe('light')
  })

  it('should reactively inherit parent appearance when no local mode is set', async () => {
    const wrapper = mount(ThemeProvider, {
      props: { themeMode: 'light' },
      slots: {
        default: () => h(ThemeProvider, null, {
          default: () => h(Consumer),
        }),
      },
    })

    expect(wrapper.find('div').attributes('data-appearance')).toBe('light')
    await wrapper.setProps({ themeMode: 'dark' })
    await nextTick()
    expect(wrapper.find('div').attributes('data-appearance')).toBe('dark')
  })

  it('should apply theme function with appearance', () => {
    const TokenConsumer = defineComponent({
      setup() {
        const themeCtx = inject(ThemeContextKey)!
        return { themeCtx }
      },
      render() {
        return h('div', {
          'data-primary': (this.themeCtx.theme.value as Theme).colorPrimary ?? '',
        })
      },
    })

    const wrapper = mount(ThemeProvider, {
      props: {
        themeMode: 'dark',
        theme: (appearance: string) => ({
          token: { colorPrimary: appearance === 'dark' ? '#177ddc' : '#1890ff' },
        }),
      },
      slots: { default: () => h(TokenConsumer) },
    })
    expect(wrapper.find('div').attributes('data-primary')).toBe('#177ddc')
  })

  it('should emit appearanceChange when themeMode changes', async () => {
    const wrapper = mount(ThemeProvider, {
      props: { themeMode: 'light' },
      slots: { default: () => h(Consumer) },
    })
    await wrapper.setProps({ themeMode: 'dark' })
    await nextTick()
    expect(wrapper.emitted('appearanceChange')).toBeTruthy()
    expect(wrapper.emitted('appearanceChange')![0]).toEqual(['dark'])
  })

  it('should invoke change callbacks exactly once', async () => {
    const onAppearanceChange = vi.fn()
    const onThemeModeChange = vi.fn()
    const wrapper = mount(ThemeProvider, {
      props: {
        themeMode: 'light',
        onAppearanceChange,
        onThemeModeChange,
      },
      slots: { default: () => h(Consumer) },
    })

    await wrapper.setProps({ themeMode: 'dark' })
    await nextTick()

    expect(onAppearanceChange).toHaveBeenCalledTimes(1)
    expect(onAppearanceChange).toHaveBeenCalledWith('dark')
    expect(onThemeModeChange).toHaveBeenCalledTimes(1)
    expect(onThemeModeChange).toHaveBeenCalledWith('dark')
  })

  describe('appearance resolution', () => {
    function mountWithModeContext(props: Record<string, unknown>) {
      let modeCtx!: ThemeModeContext
      const Probe = defineComponent({
        setup() {
          modeCtx = inject(ThemeModeKey)!
          return () => h('div', { 'data-appearance': modeCtx.appearance.value })
        },
      })
      const wrapper = mount(ThemeProvider, { props, slots: { default: () => h(Probe) } })
      return { wrapper, modeCtx }
    }

    it('lets a local themeMode take over from defaultAppearance once mounted', async () => {
      const { wrapper } = mountWithModeContext({ themeMode: 'light', defaultAppearance: 'dark' })
      await nextTick()

      expect(wrapper.find('div').attributes('data-appearance')).toBe('light')
    })

    it('lets an inherited themeMode take over from defaultAppearance once mounted', async () => {
      const wrapper = mount(ThemeProvider, {
        props: { themeMode: 'dark' },
        slots: {
          default: () => h(ThemeProvider, { defaultAppearance: 'light' }, {
            default: () => h(Consumer),
          }),
        },
      })
      await nextTick()

      expect(wrapper.find('div').attributes('data-appearance')).toBe('dark')
    })

    it('keeps defaultAppearance when no theme mode is set anywhere', async () => {
      const { wrapper } = mountWithModeContext({ defaultAppearance: 'dark' })
      await nextTick()

      expect(wrapper.find('div').attributes('data-appearance')).toBe('dark')
    })

    it('keeps a setAppearance() made before mount finished', async () => {
      let modeCtx!: ThemeModeContext
      const Eager = defineComponent({
        setup() {
          modeCtx = inject(ThemeModeKey)!
          modeCtx.setAppearance('dark')
          return () => h('div', { 'data-appearance': modeCtx.appearance.value })
        },
      })
      const wrapper = mount(ThemeProvider, {
        props: { themeMode: 'light', defaultAppearance: 'light' },
        slots: { default: () => h(Eager) },
      })
      await nextTick()

      expect(wrapper.find('div').attributes('data-appearance')).toBe('dark')
    })

    it('drops a manual setAppearance() when the theme mode changes', async () => {
      const { wrapper, modeCtx } = mountWithModeContext({ themeMode: 'light' })

      modeCtx.setAppearance('dark')
      await nextTick()
      expect(wrapper.find('div').attributes('data-appearance')).toBe('dark')

      // matchMedia reports a light system preference in the test environment.
      await wrapper.setProps({ themeMode: 'auto' })
      await nextTick()
      expect(wrapper.find('div').attributes('data-appearance')).toBe('light')
    })

    it('drops a manual setAppearance() when the system preference changes in auto mode', async () => {
      const listeners = new Set<(event: MediaQueryListEvent) => void>()
      const original = window.matchMedia
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
      }))

      try {
        const { wrapper, modeCtx } = mountWithModeContext({ themeMode: 'auto' })
        expect(wrapper.find('div').attributes('data-appearance')).toBe('light')

        modeCtx.setAppearance('dark')
        await nextTick()
        expect(wrapper.find('div').attributes('data-appearance')).toBe('dark')

        listeners.forEach(listener => listener({ matches: false } as MediaQueryListEvent))
        await nextTick()
        expect(wrapper.find('div').attributes('data-appearance')).toBe('light')

        listeners.forEach(listener => listener({ matches: true } as MediaQueryListEvent))
        await nextTick()
        expect(wrapper.find('div').attributes('data-appearance')).toBe('dark')

        wrapper.unmount()
        expect(listeners.size).toBe(0)
      } finally {
        window.matchMedia = original
      }
    })
  })

  it('exposes the token as antdv-next derived it', () => {
    const TokenConsumer = defineComponent({
      setup() {
        const themeCtx = inject(ThemeContextKey)!
        return () => h('div', {
          'data-same': String(themeCtx.antdToken.value.colorPrimary === themeCtx.theme.value.colorPrimary),
          'data-primary': themeCtx.antdToken.value.colorPrimary,
        })
      },
    })
    const wrapper = mount(ConfigProvider, {
      props: { theme: { token: { colorPrimary: '#111111', colorInfo: '#222222' } } },
      slots: {
        default: () => h(ThemeProvider, { theme: { token: { colorPrimary: '#333333' } } }, {
          default: () => h(TokenConsumer),
        }),
      },
    })

    expect(wrapper.find('div').attributes('data-primary')).toBe('#333333')
    expect(wrapper.find('div').attributes('data-same')).toBe('true')
  })
})
