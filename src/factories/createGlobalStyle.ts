import {
  defineComponent,
  onBeforeUpdate,
  onUnmounted,
  shallowRef,
  useId,
  watchEffect,
  type DefineComponent,
} from 'vue'
import type { CSSInterpolation } from '@emotion/css/create-instance'
import { serializeStyles, type Interpolation, type SerializedStyles } from '@emotion/serialize'
import { StyleSheet } from '@emotion/sheet'
import type { EmotionInstance } from '../core'
import { getGlobalStyleElements, prepareGlobalStyleOrder, registerManagedSheet, setServerGlobalStyle } from '../core/CacheManager'
import type { CreateStylesUtils, CustomToken, Theme } from '../types'
import type { ContextKeys } from '../context'
import { makeUseThemeContext, type ThemeFallbackDefaults } from '../composables/useThemeContext'
import { createResponsiveUtil } from '../utils'
import { isBrowser } from '../utils/env'

/**
 * Argument of a global style factory or template interpolation.
 * `theme` mirrors upstream antd-style (`p => p.theme.colorPrimary`).
 */
export type GlobalStyleUtils<T extends object = CustomToken> = CreateStylesUtils<T> & {
  theme: Theme<T>
}

export type GlobalStyleFactory<T extends object = CustomToken> = (
  utils: GlobalStyleUtils<T>,
) => Record<string, unknown> | string | void

export type GlobalStyleInput<
  P extends object = Record<string, unknown>,
  T extends object = CustomToken,
> = Array<TemplateStringsArray | Interpolation<GlobalStyleUtils<T> & P>>

/**
 * Result of `createGlobalStyle`: call it in `setup()` as a composable, or render it as a
 * component (`<Global />`), as in upstream antd-style.
 */
export type GlobalStyleHook<P extends object = Record<string, unknown>> =
  & ((propsOrGetter?: P | (() => P)) => void)
  & DefineComponent

export interface CreateGlobalStyle<T extends object = CustomToken> {
  (factory: GlobalStyleFactory<T>): GlobalStyleHook
  <P extends object = Record<string, unknown>>(...styles: GlobalStyleInput<P, T>): GlobalStyleHook<P>
}

export interface MakeCreateGlobalStyleOptions {
  cssVar?: Record<string, string>
}

export function makeCreateGlobalStyle(
  defaultEmotion: EmotionInstance,
  keys?: ContextKeys,
  options?: MakeCreateGlobalStyleOptions,
  defaults?: ThemeFallbackDefaults,
): CreateGlobalStyle {
  const cssVar = options?.cssVar ?? {}
  const { useEngine, useThemeContext } = makeUseThemeContext(keys, defaultEmotion, {
    ...defaults,
    cssVar: defaults?.cssVar ?? options?.cssVar,
  })

  return function createGlobalStyle(...styles: GlobalStyleInput) {
    // A lone function is the factory form; anything else is serialized like a css`` template.
    const factory = styles.length === 1 && typeof styles[0] === 'function'
      ? styles[0] as GlobalStyleFactory
      : undefined

    function useGlobalStyle(propsOrGetter?: object | (() => object)): void {
      // Without a ThemeProvider the theme falls back to the nearest antdv-next ConfigProvider.
      const themeCtx = useThemeContext()
      const engine = useEngine()

      prepareGlobalStyleOrder(engine.cache)
      const owner = useId()
      let globalSheet: StyleSheet | undefined
      let anchor: HTMLMetaElement | undefined
      let unregisterSheet: (() => void) | undefined

      const getGlobalSheet = () => {
        if (globalSheet) return globalSheet

        const { container, insertionPoint, prepend, before } = engine.sheet
        const sheetKey = `${engine.cache.key}-global`
        const globalElements = getGlobalStyleElements(engine.cache)
        const serverTag = globalElements
          .filter((node): node is HTMLStyleElement => node.nodeName === 'STYLE')
          .find(tag => tag.hasAttribute('data-antdv-global-ssr')
            && tag.getAttribute('data-emotion') === sheetKey
            && tag.getAttribute('data-antdv-global') === owner)
        // Keep a permanent position even when a reactive factory temporarily returns no styles.
        anchor = (container.ownerDocument ?? document).createElement('meta')
        anchor.setAttribute('data-antdv-global-anchor', engine.cache.key)
        const previous = globalElements[globalElements.length - 1]
          ?? engine.sheet.tags[engine.sheet.tags.length - 1]
        container.insertBefore(anchor, serverTag ? serverTag.nextSibling : previous
          ? previous.nextSibling : insertionPoint
          ? insertionPoint.nextSibling
          : prepend ? container.firstChild : before)
        globalSheet = new StyleSheet({
          key: sheetKey,
          container,
          nonce: engine.sheet.nonce,
          speedy: engine.sheet.isSpeedy,
        })
        globalSheet.before = anchor
        if (serverTag) globalSheet.hydrate([serverTag])
        unregisterSheet = registerManagedSheet(engine.cache, globalSheet)
        return globalSheet
      }

      watchEffect(() => {
        const themeValue = themeCtx.theme.value
        const responsive = createResponsiveUtil(themeValue, engine)

        const effectiveCssVar = themeCtx.cssVar?.value ?? cssVar

        const utils: GlobalStyleUtils = {
          token: themeValue,
          theme: themeValue,
          css: engine.css.bind(engine),
          cx: engine.cx.bind(engine),
          prefixCls: themeValue.prefixCls,
          iconPrefixCls: themeValue.iconPrefixCls,
          isDarkMode: themeValue.isDarkMode,
          appearance: themeValue.appearance,
          responsive,
          stylish: themeValue.stylish,
          cssVar: effectiveCssVar,
        }
        const props = typeof propsOrGetter === 'function' ? propsOrGetter() : propsOrGetter
        const mergedProps = { ...utils, ...props, theme: themeValue }

        let serialized: SerializedStyles | undefined
        if (factory) {
          const rawStyles = factory(mergedProps) as CSSInterpolation | void
          if (rawStyles) serialized = serializeStyles([rawStyles], engine.cache.registered)
        } else {
          // Function interpolations receive the merged props, e.g. `${p => p.theme.colorPrimary}`.
          serialized = serializeStyles(styles, engine.cache.registered, mergedProps)
        }
        const sheet = isBrowser ? getGlobalSheet() : engine.sheet
        if (isBrowser) sheet.flush()
        let css = ''

        while (serialized) {
          // Distinguish unscoped CSS from the same serialization used by css().
          const rules = engine.cache.insert('', { ...serialized, name: `${serialized.name}-global` }, sheet, false)
          if (typeof rules === 'string') css += rules
          serialized = serialized.next
        }
        if (isBrowser) sheet.tags.forEach(tag => tag.setAttribute('data-antdv-global', owner))
        else setServerGlobalStyle(engine.cache, owner, css)
      })

      onUnmounted(() => {
        globalSheet?.flush()
        unregisterSheet?.()
        globalSheet = undefined
        anchor?.remove()
        anchor = undefined
      })
    }

    const GlobalStyle = defineComponent({
      name: 'GlobalStyle',
      inheritAttrs: false,
      setup(_, { attrs }) {
        // attrs are not reactive; snapshot them on every update so the styles follow.
        const props = shallowRef<object>({ ...attrs })
        onBeforeUpdate(() => { props.value = { ...attrs } })
        useGlobalStyle(() => props.value)
        return () => null
      },
    })
    // Vue resolves a function carrying `__vccOpts` to those options, so the composable
    // can also be rendered as `<Global />`.
    Object.defineProperty(useGlobalStyle, '__vccOpts', { value: GlobalStyle })

    return useGlobalStyle as GlobalStyleHook
  } as CreateGlobalStyle
}
