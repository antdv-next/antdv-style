import { theme as antdTheme } from 'antdv-next'
import { DEFAULT_CSS_VAR_PREFIX } from '../core/constants'

export interface CSSVarOptions {
  prefix?: string
}

/**
 * Convert camelCase token key to kebab-case CSS variable name.
 * Matches upstream antd-style's toKebabCase:
 * - colorPrimary → color-primary
 * - paddingLG → padding-lg
 * - screenXSMax → screen-xs-max
 * - yellow1 → yellow-1
 * - blue10 → blue-10
 */
function toKebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([a-z])(\d)/g, '$1-$2')
    .replace(/(\d)([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
}

function tokenKeyToCSSVarName(key: string, prefix: string): string {
  return `--${prefix}-${toKebabCase(key)}`
}

/**
 * Generate CSS variable declarations from a token object.
 * Default prefix is 'ant' to match antdv-next's CSS variable prefix.
 */
export function tokenToCSSVar(token: Record<string, unknown>, options?: CSSVarOptions): string {
  const prefix = options?.prefix ?? DEFAULT_CSS_VAR_PREFIX
  const declarations: string[] = []

  for (const [key, value] of Object.entries(token)) {
    if (key.startsWith('_') || key.includes('-') || typeof value === 'object' || typeof value === 'function') {
      continue
    }
    const varName = tokenKeyToCSSVarName(key, prefix)
    declarations.push(`${varName}: ${value as string | number | boolean};`)
  }

  return declarations.join('\n')
}

/**
 * Create a proxy object that maps token keys to CSS `var()` references.
 * Default prefix is 'ant' to match antdv-next's CSS variable prefix.
 *
 * Usage: `cssVar.colorPrimary` returns `var(--ant-color-primary)`
 *
 * When prefix is not 'ant', adds a fallback to the ant-prefixed variable:
 * `cssVar.colorPrimary` → `var(--my-prefix-color-primary, var(--ant-color-primary))`
 */
export function createCSSVarProxy(options?: CSSVarOptions): Record<string, string> {
  const prefix = options?.prefix ?? DEFAULT_CSS_VAR_PREFIX
  const needFallback = prefix !== DEFAULT_CSS_VAR_PREFIX

  const resolve = (prop: string | symbol): string | undefined => {
    // Symbols, Vue's internal `__v_*` probes and Object.prototype members are not tokens.
    if (typeof prop !== 'string' || prop.startsWith('__v_') || prop in Object.prototype) {
      return undefined
    }
    const kebab = toKebabCase(prop)
    if (needFallback) {
      return `var(--${prefix}-${kebab}, var(--${DEFAULT_CSS_VAR_PREFIX}-${kebab}))`
    }
    return `var(--${prefix}-${kebab})`
  }

  return new Proxy({} as Record<string, string>, {
    // Fall through to the plain object for `toString`, `valueOf` and friends.
    get: (target, prop, receiver) => resolve(prop) ?? Reflect.get(target, prop, receiver),
    has: (target, prop) => resolve(prop) !== undefined || Reflect.has(target, prop),
    // Enumerate like upstream's `generateCSSVarMap`: one camelCase key per antd token.
    ownKeys: () => getTokenKeys(),
    getOwnPropertyDescriptor(_target, prop) {
      if (typeof prop !== 'string' || !getTokenKeys().includes(prop)) return undefined
      return { value: resolve(prop), enumerable: true, configurable: true, writable: false }
    },
  })
}

let tokenKeys: string[] | undefined

/** antd token names, read lazily so importing this module never touches antdv-next state. */
function getTokenKeys(): string[] {
  if (!tokenKeys) {
    // Optional call: test doubles of antdv-next may not implement getDesignToken.
    const getDesignToken = antdTheme.getDesignToken as (() => object) | undefined
    tokenKeys = typeof getDesignToken === 'function'
      // antd tokens also carry kebab-case aliases (`blue-1`) and private `_` fields.
      ? Object.keys(getDesignToken()).filter(key => !key.includes('-') && !key.startsWith('_'))
      : []
  }
  return tokenKeys
}
