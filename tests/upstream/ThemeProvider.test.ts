/**
 * Ported from upstream antd-style: tests/components/ThemeProvider.test.tsx
 * https://github.com/ant-design/antd-style/blob/master/tests/components/ThemeProvider.test.tsx
 */
import { mount } from '@vue/test-utils'
import { App, theme } from 'antdv-next'
import { defineComponent, h, nextTick, type ComputedRef } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ThemeProvider,
  css,
  cx,
  styleManager,
  useTheme,
  useThemeMode,
  type MappingAlgorithm,
  type StaticInstance,
  type Theme,
} from '../../src'
import { cssOf, renderComposable } from './helpers'

interface CustomTokenParams {
  token: { colorPrimary: string }
  isDarkMode: boolean
}

// Upstream augments `CustomToken` module-wide; here the test tokens stay local.
interface TestToken {
  customBrandColor: string
  customColor?: string
  a?: string
}
const useTestTheme = () => useTheme() as unknown as ComputedRef<Theme<TestToken>>

const customTokenFn = ({ token, isDarkMode }: CustomTokenParams) => ({
  customColor: isDarkMode ? '#000' : token.colorPrimary,
  customBrandColor: isDarkMode ? token.colorPrimary : '#FFF',
})

describe('ThemeProvider', () => {
  describe('antd theme', () => {
    it('injects a token', () => {
      const { result } = renderComposable(useTheme, children => h(
        ThemeProvider,
        { theme: { token: { colorPrimary: '#000' } } },
        children,
      ))

      // The seed goes through the algorithm, so the short hex comes back normalised.
      expect(result.value.colorPrimary).toBe('#000000')
    })

    it('injects an algorithm only', () => {
      const { result } = renderComposable(useTheme, children => h(
        ThemeProvider,
        { theme: { algorithm: theme.compactAlgorithm } },
        children,
      ))

      expect(result.value.fontSize).toBe(12)
    })

    it('injects a custom algorithm for dark mode', () => {
      const customDarkAlgorithm: MappingAlgorithm = (seedToken, mapToken) => ({
        ...theme.darkAlgorithm(seedToken, mapToken),
        colorBgLayout: '#20252b',
        colorBgContainer: '#282c34',
        colorBgElevated: '#32363e',
      })
      const { result } = renderComposable(useTheme, children => h(
        ThemeProvider,
        {
          appearance: 'dark',
          theme: mode => (mode === 'dark'
            ? { algorithm: [theme.compactAlgorithm, customDarkAlgorithm] }
            : undefined),
        },
        children,
      ))

      expect(result.value.colorPrimary).toBe('#1668dc')
      expect(result.value.colorBgLayout).toBe('#20252b')
      expect(result.value.fontSize).toBe(12)
    })

    it('derives tokens from the seed instead of echoing it', () => {
      const { result } = renderComposable(useTheme, children => h(
        ThemeProvider,
        { appearance: 'dark', theme: { token: { colorPrimary: '#1677ff' } } },
        children,
      ))

      // Same seed as the default theme, so the dark algorithm has to produce the dark primary.
      expect(result.value.colorPrimary).toBe('#1668dc')
    })
  })

  describe('custom theme', () => {
    it('custom token', () => {
      const Demo = defineComponent({
        setup() {
          const current = useTestTheme()
          return () => h('div', { style: { color: current.value.customBrandColor } }, current.value.customBrandColor)
        },
      })
      const wrapper = mount(() => h(
        ThemeProvider,
        { customToken: { customBrandColor: '#c956df' } },
        () => h(Demo),
      ))
      const node = wrapper.find('div')

      expect(node.text()).toBe('#c956df')
      expect(node.attributes('style')).toContain('color: #c956df')
    })

    it('custom stylish', () => {
      const { result } = renderComposable(useTestTheme, children => h(
        ThemeProvider,
        {
          customStylish: ({ css }) => ({
            defaultText: css`
              font-size: 14px;
              font-weight: 500;
              color: #333;
            `,
          }),
        },
        children,
      ))
      const defaultText = (result.value.stylish as unknown as Record<string, string>).defaultText

      expect(cssOf(styleManager, defaultText)).toBe('font-size:14px;font-weight:500;color:#333;')
    })

    it('custom token function', async () => {
      const { result: light } = renderComposable(useTestTheme, children => h(
        ThemeProvider,
        { customToken: customTokenFn },
        children,
      ))
      expect(light.value.customColor).toBe('#1677ff')
      expect(light.value.customBrandColor).toBe('#FFF')

      const { result: dark } = renderComposable(useTestTheme, children => h(
        ThemeProvider,
        { appearance: 'dark', customToken: customTokenFn },
        children,
      ))
      await nextTick()
      expect(dark.value.customColor).toBe('#000')
      expect(dark.value.customBrandColor).toBe('#1668dc')
    })

    it('custom stylish function', () => {
      const { result } = renderComposable(useTestTheme, children => h(
        ThemeProvider,
        { customStylish: ({ css }) => ({ x: css`` }) },
        children,
      ))
      const x = (result.value.stylish as unknown as Record<string, string>).x

      // Upstream asserts an empty serialized style; here `css` already returns the class name.
      expect(cssOf(styleManager, x)).toBe('')
    })

    it('custom tokens under nested ThemeProviders', () => {
      const { result } = renderComposable(useTestTheme, children => h(
        ThemeProvider,
        { customToken: customTokenFn },
        () => h(ThemeProvider, { customToken: { a: 'red' } }, children),
      ))

      expect(result.value.customColor).toBe('#1677ff')
      expect(result.value.customBrandColor).toBe('#FFF')
      expect(result.value.a).toBe('red')
    })

    it('algorithms under nested ThemeProviders', async () => {
      const paint = (colorBgLayout: string): MappingAlgorithm => (designToken, derivativeToken) => ({
        ...designToken,
        ...derivativeToken!,
        colorBgLayout,
      })
      const { result } = renderComposable(useTestTheme, children => h(
        ThemeProvider,
        { theme: { algorithm: paint('#213da2') }, customToken: { a: 'red', customColor: 'world' } },
        () => h(
          ThemeProvider,
          { theme: { algorithm: paint('#123ffa') }, customToken: { a: 'ttt' } },
          children,
        ),
      ))
      await nextTick()

      expect(result.value.colorBgLayout).toBe('#123ffa')
      expect(result.value.a).toBe('ttt')
      expect(result.value.customColor).toBe('world')
    })
  })

  describe('theme switching', () => {
    const originalMatchMedia = window.matchMedia

    beforeEach(() => {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: true,
          media: query,
          onchange: null,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
      })
    })

    afterEach(() => {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      })
    })

    it('auto mode', () => {
      const { result } = renderComposable(useThemeMode, children => h(
        ThemeProvider,
        { themeMode: 'auto' },
        children,
      ))

      expect(result.themeMode.value).toBe('auto')
      // The mocked system preference is dark.
      expect(result.appearance.value).toBe('dark')
      expect(result.browserPrefers.value).toBe('dark')
    })
  })

  it('scopes styles together with App', () => {
    const Demo = defineComponent({
      props: { id: String },
      setup(props) {
        return () => h('div', { 'data-testid': props.id, 'class': 'container' }, [h('a', { href: '' }, 'node')])
      },
    })
    const scoped = cx(css`
      .container {
        color: rgb(255, 0, 0);
      }
    `)
    const wrapper = mount(() => [
      h(Demo, { id: 'without' }),
      h(ThemeProvider, null, () => h(App, { class: scoped }, () => h(Demo, { id: 'within' }))),
    ], { attachTo: document.body })

    const within = wrapper.find('[data-testid="within"]').element
    const without = wrapper.find('[data-testid="without"]').element

    expect(within.closest(`.${scoped}`)).not.toBeNull()
    expect(without.closest(`.${scoped}`)).toBeNull()
    expect(cssOf(styleManager, scoped)).toBe('.container{color:rgb(255,0,0);}')
    wrapper.unmount()
  })

  describe('static instances', () => {
    it('hands out the static instances', () => {
      let message: StaticInstance['message'] | undefined
      mount(() => h(
        ThemeProvider,
        { getStaticInstance: (instances: StaticInstance) => { message = instances.message } },
        () => h('div', { class: 'container' }, [h('a', { href: '' }, 'node')]),
      ))

      expect(message?.success).toBeTypeOf('function')
    })

    it('applies prefixCls to them', async () => {
      let message!: StaticInstance['message']
      let notification!: StaticInstance['notification']
      const wrapper = mount(() => h(
        ThemeProvider,
        {
          prefixCls: 'demo',
          getStaticInstance: (instances: StaticInstance) => {
            message = instances.message
            notification = instances.notification
          },
          staticInstanceConfig: {
            message: { maxCount: 1, getContainer: () => document.getElementById('xxx')! },
            notification: { getContainer: () => document.getElementById('xxx')! },
          },
        },
        () => h('div', { id: 'xxx', class: 'container' }, [h('a', { href: '' }, 'node')]),
      ), { attachTo: document.body })

      message.success('success')
      await vi.waitFor(() => {
        expect(document.getElementsByClassName('demo-message').length).toBeGreaterThan(0)
      })
      expect(document.getElementById('xxx')!.getElementsByClassName('demo-message')).toHaveLength(1)

      notification.warning({ title: '123' })
      await vi.waitFor(() => {
        expect(document.getElementById('xxx')!.getElementsByClassName('demo-notification')).toHaveLength(1)
      })
      wrapper.unmount()
    })
  })
})
