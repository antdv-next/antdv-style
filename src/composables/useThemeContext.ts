import { theme as antdTheme } from 'antdv-next'
import { useConfig as useAntdvConfig } from 'antdv-next/dist/config-provider/context'
import { computed, customRef, effectScope, inject, shallowRef, type Ref } from 'vue'
import { StyleEngineKey, ThemeContextKey, ThemeModeKey } from '../context'
import type { ContextKeys, ThemeContext, ThemeModeContext } from '../context'
import type { EmotionInstance } from '../core'
import { DEFAULT_ICON_PREFIX_CLS, DEFAULT_PREFIX_CLS } from '../core/constants'
import { defaultEmotion as sharedEmotion } from '../factories/createStaticStyles'
import type { AntdToken, Appearance, BrowserPrefers, FullStylish, Theme, ThemeMode } from '../types'
import { createAntdStylish } from '../utils/antdStylish'
import { createCSSVarProxy } from '../utils/cssVar'

/**
 * Instance-level defaults used when no `<ThemeProvider>` is mounted above the caller.
 */
export interface ThemeFallbackDefaults {
  prefixCls?: string
  iconPrefixCls?: string
  customToken?: Record<string, unknown>
  /** CSS variable map of the owning instance, used when ConfigProvider sets no prefix. */
  cssVar?: Record<string, string>
}

let standaloneThemeMode: ThemeModeContext | undefined

/**
 * Theme mode state without a ThemeProvider, matching upstream's default
 * `ThemeModeContext` value: light appearance and no-op setters.
 */
function getStandaloneThemeMode(): ThemeModeContext {
  if (standaloneThemeMode) return standaloneThemeMode

  // Detached scope: these constants must outlive the component that first asked for them.
  effectScope(true).run(() => {
    standaloneThemeMode = {
      themeMode: shallowRef<ThemeMode>('light') as Readonly<Ref<ThemeMode>>,
      appearance: computed<Appearance>(() => 'light'),
      isDarkMode: computed(() => false),
      // Read on access: nothing subscribes to the media query without a ThemeProvider.
      browserPrefers: customRef<BrowserPrefers>(() => ({
        get: () => (
          typeof window !== 'undefined'
          && typeof window.matchMedia === 'function'
          && window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
        ),
        set: () => {},
      })),
      setAppearance: () => {},
      setThemeMode: () => {},
    }
  })
  return standaloneThemeMode!
}

/**
 * Theme without a ThemeProvider (upstream `createUseTheme`): tokens and prefixes come from
 * the nearest antdv-next ConfigProvider, custom tokens from the instance defaults.
 */
function createStandaloneThemeContext(
  engine: EmotionInstance,
  mode: ThemeModeContext,
  defaults?: ThemeFallbackDefaults,
): ThemeContext {
  const config = useAntdvConfig()
  const { token } = antdTheme.useToken()

  const antdToken = computed(() => token.value as AntdToken)
  const customToken = computed<Record<string, unknown>>(() => defaults?.customToken ?? {})
  const prefixCls = computed(() => {
    const antdPrefixCls = config.value.getPrefixCls?.() ?? DEFAULT_PREFIX_CLS
    // Only a non-default instance prefix overrides ConfigProvider (upstream #126).
    return defaults?.prefixCls && defaults.prefixCls !== DEFAULT_PREFIX_CLS
      ? defaults.prefixCls
      : antdPrefixCls
  })
  const iconPrefixCls = computed(() => (
    defaults?.iconPrefixCls ?? config.value.iconPrefixCls ?? DEFAULT_ICON_PREFIX_CLS
  ))
  const cssVar = computed(() => {
    const configured = config.value.theme?.cssVar
    const prefix = typeof configured === 'object' ? configured.prefix : undefined
    return prefix ? createCSSVarProxy({ prefix }) : defaults?.cssVar ?? createCSSVarProxy()
  })
  const stylish = computed(() => (
    createAntdStylish(engine.css.bind(engine), antdToken.value) as FullStylish
  ))
  const theme = computed(() => ({
    ...antdToken.value,
    ...customToken.value,
    stylish: stylish.value,
    appearance: mode.appearance.value,
    isDarkMode: mode.isDarkMode.value,
    themeMode: mode.themeMode.value,
    browserPrefers: mode.browserPrefers.value,
    prefixCls: prefixCls.value,
    iconPrefixCls: iconPrefixCls.value,
  }) as Theme)

  return { theme, antdToken, customToken, prefixCls, iconPrefixCls, cssVar }
}

export function makeUseThemeContext(
  keys?: ContextKeys,
  defaultEmotion?: EmotionInstance,
  defaults?: ThemeFallbackDefaults,
) {
  const themeKey = keys?.themeContextKey ?? ThemeContextKey
  const modeKey = keys?.themeModeKey ?? ThemeModeKey
  const engineKey = keys?.styleEngineKey ?? StyleEngineKey

  const useEngine = (): EmotionInstance => (
    inject(engineKey, undefined) ?? defaultEmotion ?? sharedEmotion
  )
  const useThemeModeContext = (): ThemeModeContext => (
    inject(modeKey, undefined) ?? getStandaloneThemeMode()
  )
  const useThemeContext = (): ThemeContext => (
    inject(themeKey, undefined)
    ?? createStandaloneThemeContext(useEngine(), useThemeModeContext(), defaults)
  )

  return { useEngine, useThemeContext, useThemeModeContext }
}
