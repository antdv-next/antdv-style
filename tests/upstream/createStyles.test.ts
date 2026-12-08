/**
 * Ported from upstream antd-style: tests/functions/createStyles.test.tsx,
 * createStyish.test.tsx and createInstance.test.tsx
 * https://github.com/ant-design/antd-style/tree/master/tests/functions
 */
import { mount } from '@vue/test-utils'
import { Button, ConfigProvider } from 'antdv-next'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import {
  ThemeProvider,
  createInstance,
  createStyles,
  createStylish,
  css,
  styleManager,
} from '../../src'
import { cssOf, renderComposable } from './helpers'

describe('createStyles', () => {
  describe('without a ThemeProvider', () => {
    it('style functions receive the antd token', () => {
      const useStyles = createStyles(({ token, css }) => ({
        container: css`
          background-color: ${token.colorBgLayout};
          padding: 24px;
        `,
        card: css`
          margin-top: ${token.marginLG}px;
        `,
      }))
      const { result } = renderComposable(useStyles)

      expect(cssOf(styleManager, result.styles.container)).toContain('background-color:#f5f5f5;')
      expect(cssOf(styleManager, result.styles.card)).toContain('margin-top:24px;')
    })

    it('a single css string works', () => {
      const useStyles = createStyles(({ token, css }) => css`
        background-color: ${token.colorBgContainer};
        padding: 24px;
      `)
      const { result } = renderComposable(useStyles)

      expect(typeof result.styles).toBe('string')
      expect(cssOf(styleManager, result.styles)).toContain('background-color:#ffffff;')
    })

    it('exposes prefixCls from the surrounding ConfigProvider', () => {
      const useStyles = createStyles(({ css, prefixCls }) => ({
        button: css`
          &.${prefixCls}-btn {
            background: lightsteelblue;
          }
        `,
      }))
      const App = defineComponent({
        setup() {
          const result = useStyles()
          return () => h(Button, { class: result.styles.button }, () => 'CP Button')
        },
      })
      const wrapper = mount(() => h(ConfigProvider, { prefixCls: 'cp' }, () => h(App)))
      const button = wrapper.find('button')

      expect(button.classes()).toContain('cp-btn')
      const generated = button.classes().find(name => name.startsWith('acss-'))!
      expect(cssOf(styleManager, generated)).toContain('&.cp-btn{background:lightsteelblue;}')
    })

    // antdv-next's ConfigProvider does not write `iconPrefixCls` into its config context
    // (antd does), so consumers always read the default. Flip this once that is fixed.
    it.fails('exposes iconPrefixCls from the surrounding ConfigProvider', () => {
      const useStyles = createStyles(({ iconPrefixCls }) => ({ marker: iconPrefixCls }))
      const { result } = renderComposable(useStyles, children => h(
        ConfigProvider,
        { iconPrefixCls: 'cpicon' },
        children,
      ))

      expect(result.styles.marker).toBe('cpicon')
    })

    it('style objects', () => {
      const useStyles = createStyles({
        container: { backgroundColor: '#f5f5f5', padding: 24 },
        card: { marginTop: 16 },
      })
      const { result } = renderComposable(useStyles)

      expect(cssOf(styleManager, result.styles.container)).toBe('background-color:#f5f5f5;padding:24px;')
      expect(cssOf(styleManager, result.styles.card)).toBe('margin-top:16px;')
    })

    it('css template values', () => {
      const useStyles = createStyles({
        container: css`
          background-color: #f5f5f5;
          padding: 24px;
        `,
      })
      const { result } = renderComposable(useStyles)

      expect(cssOf(styleManager, result.styles.container)).toContain('background-color:#f5f5f5;')
    })

    it('cx merges css with plain class names', () => {
      const useStyles = createStyles(({ token, cx, css }) => ({
        container: cx(
          css`
            background-color: ${token.colorBgLayout};
            padding: 24px;
          `,
          'with-cx',
        ),
      }))
      const { result } = renderComposable(useStyles)
      const classNames = result.styles.container.split(' ')

      expect(classNames).toContain('with-cx')
      const generated = classNames.find(name => name.startsWith('acss-'))!
      expect(cssOf(styleManager, generated)).toContain('background-color:#f5f5f5;')
    })

    it('returns the theme next to the styles', () => {
      const useStyles = createStyles(({ token }) => ({
        container: { color: token.colorPrimary },
      }))
      const { result } = renderComposable(useStyles)

      expect(cssOf(styleManager, result.styles.container)).toBe('color:#1677ff;')
      expect(result.theme.colorBgLayout).toBe('#f5f5f5')
      expect(result.prefixCls).toBe('ant')
    })
  })

  it('responds to nested themes', () => {
    const customToken = ({ token, isDarkMode }: { token: { colorPrimary: string }; isDarkMode: boolean }) => ({
      customColor: isDarkMode ? '#000' : token.colorPrimary,
      customBrandColor: isDarkMode ? token.colorPrimary : '#FFF',
    })
    const useStyles = createStyles(({ token, css }) => {
      const custom = token as unknown as { customColor: string; a: string }
      return {
        container: css`
          background-color: ${custom.customColor};
          color: ${custom.a};
        `,
      }
    })
    const { result } = renderComposable(useStyles, children => h(
      ThemeProvider,
      { customToken },
      () => h(ThemeProvider, { customToken: { a: 'red' } }, children),
    ))

    const styles = cssOf(styleManager, result.styles.container)
    expect(styles).toContain('background-color:#1677ff;')
    expect(styles).toContain('color:red;')
  })

  describe('responsive utility', () => {
    it('breakpoints and device aliases', () => {
      const useStyles = createStyles(({ css, responsive }) => ({
        container: css`
          background-color: blue;
          ${responsive({
            xs: css`
              background-color: red;
            `,
            desktop: { backgroundColor: 'green' },
          })}
        `,
      }))
      const { result } = renderComposable(useStyles)
      const styles = cssOf(styleManager, result.styles.container)

      expect(styles).toContain('background-color:blue;')
      expect(styles).toContain('@media (max-width:575px){background-color:red;}')
      expect(styles).toContain('@media (min-width:1600px){background-color:green;}')
    })

    it('an unknown breakpoint outputs nothing', () => {
      const useStyles = createStyles(({ css, responsive }) => css`
        background-color: blue;
        ${responsive({
          // @ts-expect-error unknown breakpoint
          xxx: css`
            background-color: red;
          `,
        })}
      `)
      const { result } = renderComposable(useStyles)
      const styles = cssOf(styleManager, result.styles)

      expect(styles).toContain('background-color:blue;')
      expect(styles).not.toContain('@media')
    })
  })
})

describe('createStylish', () => {
  const useCommonStylish = createStylish(({ token, css }) => {
    const containerBgHover = css`
      cursor: pointer;
      transition: 150ms background-color ease-in-out;
      &:hover {
        background: ${token.colorFillQuaternary};
      }
    `
    return {
      containerBgL2: css`
        ${containerBgHover};
        border-radius: 4px;
        background: ${token.colorFillQuaternary};
      `,
    }
  })

  it('composes styles without a ThemeProvider', () => {
    const { result } = renderComposable(useCommonStylish)
    const styles = cssOf(styleManager, result.value.containerBgL2)

    // The interpolated class is expanded into its declarations, as with SerializedStyles upstream.
    expect(styles).toContain('cursor:pointer;')
    expect(styles).toContain('border-radius:4px;')
    expect(styles).toContain('background:rgba(0,0,0,0.02);')
  })
})

describe('createInstance', () => {
  const instance = createInstance({
    key: 'xxx',
    prefixCls: 'test',
    speedy: true,
    customToken: { x: '123', y: 12345 },
  })
  type CustomTheme = { x: string; y: number }

  it('creates an isolated style instance with the given key and speedy flag', () => {
    expect(instance.styleManager.sheet.key).toBe('xxx')
    expect(instance.styleManager.sheet.isSpeedy).toBe(true)
  })

  it('useTheme returns the instance prefixCls', () => {
    const { result } = renderComposable(instance.useTheme)
    expect(result.value.prefixCls).toBe('test')
  })

  it('a custom instance prefixCls wins over the ConfigProvider prefixCls', () => {
    const useStyles = instance.createStyles(({ prefixCls }) => ({ marker: prefixCls }))
    const { result } = renderComposable(useStyles, children => h(
      ConfigProvider,
      { prefixCls: 'cp' },
      children,
    ))

    expect(result.styles.marker).toBe('test')
    expect(result.prefixCls).toBe('test')
  })

  it('an instance created with the default prefixCls defers to ConfigProvider', () => {
    const plain = createInstance({ key: 'plain', prefixCls: 'ant' })
    const { result } = renderComposable(plain.useTheme, children => h(
      ConfigProvider,
      { prefixCls: 'cp' },
      children,
    ))

    expect(result.value.prefixCls).toBe('cp')
    plain.dispose()
  })

  it('useTheme carries the instance custom token', () => {
    const { result } = renderComposable(instance.useTheme)
    expect((result.value as unknown as CustomTheme).x).toBe('123')
  })

  it('the key defaults to zcss', () => {
    const unnamed = createInstance({ prefixCls: 'test', speedy: true })
    expect(unnamed.styleManager.sheet.key).toBe('zcss')
    unnamed.dispose()
  })

  describe('ThemeProvider', () => {
    it('keeps the instance custom token', () => {
      const { result } = renderComposable(instance.useTheme, children => h(
        instance.ThemeProvider,
        null,
        children,
      ))
      const theme = result.value as unknown as CustomTheme

      expect(theme.x).toBe('123')
      expect(theme.y).toBe(12345)
    })

    it('merges its own custom token over the instance one', () => {
      const { result } = renderComposable(instance.useTheme, children => h(
        instance.ThemeProvider,
        { customToken: { x: '222' } },
        children,
      ))
      const theme = result.value as unknown as CustomTheme

      expect(theme.x).toBe('222')
      expect(theme.y).toBe(12345)
    })
  })
})
