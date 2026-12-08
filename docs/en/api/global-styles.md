# createGlobalStyle

<RuntimeCapabilitiesDemo variant="global" />

Inject reactive global CSS that updates automatically when the theme changes.

## Signature

```typescript
// Factory form
function createGlobalStyle(
  factory: (utils: GlobalStyleUtils) => Record<string, unknown> | string | void
): GlobalStyleHook

// Tagged template form, as in antd-style
function createGlobalStyle<P extends object>(
  strings: TemplateStringsArray,
  ...interpolations: Array<Interpolation<GlobalStyleUtils & P>>
): GlobalStyleHook<P>
```

The result of `createGlobalStyle` is both a composable and a component: call it inside a component's `setup`, or render it in a template (`<Global />`), to activate the styles. Styles are injected into the active Emotion engine container (`<head>` by default), honoring its nonce, insertion point, and Stylis configuration; they are removed when the component is unmounted.

## Factory Argument

The `factory` and template interpolations receive the same `utils` object as `createStyles`, plus `theme`:

| Property | Type | Description |
|----------|------|-------------|
| `token` | `Theme` | Full design token object |
| `theme` | `Theme` | Same as `token`; matches antd-style's `p.theme` |
| `css` | `(styles: object) => string` | Emotion css helper |
| `cx` | `(...args) => string` | Merge class names |
| `prefixCls` | `string` | Component class prefix |
| `iconPrefixCls` | `string` | Icon class prefix |
| `isDarkMode` | `boolean` | Whether dark mode is active |
| `appearance` | `Appearance` | Current appearance (built-in `'light'` / `'dark'`, plus custom values) |
| `responsive` | `ResponsiveUtil` | Theme-breakpoint-aware responsive media-query helpers |
| `stylish` | `object` | Shared stylish presets |
| `cssVar` | `Record<string, string>` | CSS variable map |

The factory should return a selector-to-styles map (`Record<string, StyleObject>`) or a raw CSS string.

## Example

```vue
<script setup>
import { createGlobalStyle } from 'antdv-style'

const useGlobalStyle = createGlobalStyle(({ token, isDarkMode }) => ({
  body: {
    backgroundColor: isDarkMode ? token.colorBgContainer : '#fff',
    color: token.colorText,
  },
  'a, a:visited': {
    color: token.colorPrimary,
  },
}))

useGlobalStyle()
</script>
```

### Tagged Template and Component Usage

```vue
<script setup>
import { createGlobalStyle } from 'antdv-style'

const Global = createGlobalStyle`
  body {
    color: ${p => p.theme.colorText};
    background: ${p => (p.isDarkMode ? p.theme.colorBgLayout : '#fff')};
  }
`
</script>

<template>
  <Global />
</template>
```

When rendered as a component, its attrs are merged into the interpolation argument; when called as a composable, pass an object or a getter:

```vue
<script setup>
import { createGlobalStyle } from 'antdv-style'

const Spacing = createGlobalStyle`
  .stack > * + * {
    margin-top: ${p => p.gap}px;
  }
`
</script>

<template>
  <Spacing :gap="8" />
</template>
```

## Notes

- Within one engine, the main Emotion sheet (`css` / `createStyles` / `injectGlobal`)
  precedes the separate `createGlobalStyle` sheets, which follow hook mount order.
  Equal-priority rules cascade in that order, not the interleaved call order of
  class and global factories. `insertionPoint` positions the engine without
  reversing hook order. SSR extraction, hydration, and CSR use the same rule.
- An initially or temporarily empty factory retains its position. Updates do not
  move it; unmounting and remounting allocates a new position.
- Works without a `<ThemeProvider>`; tokens then come from the nearest antdv-next `ConfigProvider` (or the default theme).
- The composable re-injects styles reactively whenever the theme changes.
- In SSR environments styles are injected via the Emotion cache for server-side extraction.
