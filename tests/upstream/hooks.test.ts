/**
 * Ported from upstream antd-style: tests/hooks/*.test.ts(x)
 * https://github.com/ant-design/antd-style/tree/master/tests/hooks
 */
import { ConfigProvider } from 'antdv-next'
import { h, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import {
  ThemeProvider,
  styleManager,
  useAntdStylish,
  useAntdTheme,
  useAntdToken,
  useResponsive,
  useTheme,
  useThemeMode,
} from '../../src'
import { cssOf, renderComposable } from './helpers'

const lightButtonHover
  = 'background-color:#ffffff;border:1px solid #d9d9d9;cursor:pointer;:hover{color:#4096ff;border-color:#4096ff;}:active{color:#0958d9;border-color:#0958d9;}'

describe('useTheme', () => {
  it('without a Provider the theme is the default antd token', () => {
    const { result } = renderComposable(useTheme)

    expect(result.value.colorPrimary.toLowerCase()).toBe('#1677ff')
    expect(cssOf(styleManager, result.value.stylish.buttonDefaultHover)).toBe(lightButtonHover)
    expect(result.value.prefixCls).toBe('ant')
    expect(result.value.iconPrefixCls).toBe('anticon')
  })

  it('without a Provider it follows the nearest ConfigProvider', () => {
    const { result } = renderComposable(useTheme, children => h(
      ConfigProvider,
      { prefixCls: 'cp', theme: { token: { colorPrimary: '#485adf' } } },
      children,
    ))

    expect(result.value.colorPrimary.toLowerCase()).toBe('#485adf')
    expect(result.value.prefixCls).toBe('cp')
  })

  it('reads customised theme variables inside a Provider', () => {
    const { result } = renderComposable(useTheme, children => h(
      ThemeProvider,
      { theme: { token: { colorPrimary: '#485adf' } } },
      children,
    ))

    expect(result.value.colorPrimary.toLowerCase()).toBe('#485adf')
    expect(cssOf(styleManager, result.value.stylish.buttonDefaultHover)).toBe(
      'background-color:#ffffff;border:1px solid #d9d9d9;cursor:pointer;:hover{color:#7183eb;border-color:#7183eb;}:active{color:#323db8;border-color:#323db8;}',
    )
  })

  it('resolves the accurate theme under nested Providers', async () => {
    const { result } = renderComposable(useTheme, children => h(
      ThemeProvider,
      { themeMode: 'dark' },
      () => h(ThemeProvider, { defaultAppearance: 'light', prefixCls: 'kitchen' }, children),
    ))

    // defaultAppearance covers the first render only; once mounted the inherited theme
    // mode wins, as upstream.
    expect(result.value.appearance).toBe('dark')
    await nextTick()
    expect(result.value.colorPrimary.toLowerCase()).toBe('#1668dc')
    expect(result.value.prefixCls).toBe('kitchen')
  })

  describe('custom token', () => {
    it('plain value', () => {
      const { result } = renderComposable(useTheme, children => h(
        ThemeProvider,
        { customToken: { x: '222' } },
        children,
      ))
      expect((result.value as unknown as { x: string }).x).toBe('222')
    })

    it('function form', () => {
      const { result } = renderComposable(useTheme, children => h(
        ThemeProvider,
        { customToken: ({ appearance }: { appearance: string }) => ({ x: appearance }), themeMode: 'dark' },
        children,
      ))
      expect((result.value as unknown as { x: string }).x).toBe('dark')
    })
  })
})

describe('useThemeMode', () => {
  it('works without a ThemeProvider', () => {
    const { result } = renderComposable(useThemeMode)

    expect(result.appearance.value).toBe('light')
    expect(result.themeMode.value).toBe('light')
  })

  it('works inside a ThemeProvider', () => {
    const { result } = renderComposable(useThemeMode, children => h(ThemeProvider, null, children))

    expect(result.appearance.value).toBe('light')
    expect(result.themeMode.value).toBe('light')
  })

  it('reflects the themeMode passed to ThemeProvider', () => {
    const { result } = renderComposable(useThemeMode, children => h(
      ThemeProvider,
      { themeMode: 'auto' },
      children,
    ))

    expect(result.appearance.value).toBe('light')
    expect(result.themeMode.value).toBe('auto')
  })
})

describe('useAntdToken', () => {
  it('can get colorPrimary', () => {
    const { result } = renderComposable(useAntdToken)
    expect(result.value.colorPrimary.toLowerCase()).toBe('#1677ff')
  })
})

describe('useAntdTheme', () => {
  it('exposes the antd token, stylish and cssVar without a Provider', () => {
    const { result } = renderComposable(useAntdTheme)

    expect(result.value.colorPrimary.toLowerCase()).toBe('#1677ff')
    expect(cssOf(styleManager, result.value.stylish.buttonDefaultHover)).toBe(lightButtonHover)
    expect(result.value.cssVar.colorPrimary).toBe('var(--ant-color-primary)')
  })
})

describe('useAntdStylish', () => {
  it('without a Provider the stylish uses the default antd token', () => {
    const { result } = renderComposable(useAntdStylish)
    expect(cssOf(styleManager, result.value.buttonDefaultHover)).toBe(lightButtonHover)
  })

  it('follows customised theme variables inside a Provider', () => {
    const { result } = renderComposable(useAntdStylish, children => h(
      ThemeProvider,
      { theme: { token: { colorPrimary: '#485adf' } } },
      children,
    ))
    expect(cssOf(styleManager, result.value.buttonDefaultHover)).toContain(':hover{color:#7183eb;border-color:#7183eb;}')
  })

  it('resolves the accurate theme under nested Providers', async () => {
    const { result } = renderComposable(useAntdStylish, children => h(
      ThemeProvider,
      { themeMode: 'dark' },
      () => h(ThemeProvider, { defaultAppearance: 'light', prefixCls: 'kitchen' }, children),
    ))
    await nextTick()
    expect(cssOf(styleManager, result.value.buttonDefaultHover)).toBe(
      'background-color:#141414;border:1px solid #424242;cursor:pointer;:hover{color:#3c89e8;border-color:#3c89e8;}:active{color:#1554ad;border-color:#1554ad;}',
    )
  })
})

describe('useResponsive', () => {
  it('returns every breakpoint and device alias', () => {
    const { result } = renderComposable(useResponsive)

    // Values depend on the test viewport; upstream's snapshot pins the key set (incl. xxxl).
    expect(Object.keys(result).sort()).toEqual([
      'desktop', 'laptop', 'lg', 'md', 'mobile', 'sm', 'tablet', 'xl', 'xs', 'xxl', 'xxxl',
    ])
    expect(result.mobile).toBe(result.xs)
    expect(result.tablet).toBe(result.md)
    expect(result.laptop).toBe(result.lg)
    expect(result.desktop).toBe(result.xxl)
  })
})
