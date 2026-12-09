# Changelog

## 1.1.1

- Bump the `@antdv-next/cssinjs` dependency to `^1.2.1`, the version antdv-next 1.8.5 uses;
- With antdv-next 1.8.5 or later, the `iconPrefixCls` passed to `createStyles` and friends follows
  the surrounding `ConfigProvider` (earlier antdv-next versions did not write it into the config
  context, so it was always the default).

## 1.1.0

Behaviour alignment with upstream antd-style:

- `createStyles`, `createGlobalStyle`, `createStylish`, `useTheme`, `useThemeMode`,
  `useAntdToken`, `useAntdTheme`, and `useAntdStylish` no longer require a `ThemeProvider`:
  without one they fall back to the nearest antdv-next `ConfigProvider` (or the default
  theme) instead of throwing;
- `createGlobalStyle` accepts tagged templates with `p.theme` interpolations, and its result
  can be rendered as a component (`<Global />`);
- `useResponsive` gains the `xxxl` breakpoint;
- the `cssVar` proxy is enumerable (`Object.keys(cssVar)`) and no longer treats symbols or
  internal probe properties as tokens;
- ThemeProvider: seed tokens in `theme.token` no longer override the values derived by the
  algorithms (which corrects `colorPrimary` and similar tokens in dark mode);
  `defaultAppearance` only applies to the first render, after which the theme mode decides;
  a theme mode or system preference change discards an earlier manual `setAppearance()`.

## 1.0.0

The first stable release of `antdv-style`, providing the Vue 3 CSS-in-JS runtime:

- Vue 3 `ThemeProvider` and `StyleProvider` components;
- `createStyles`, `createStaticStyles`, `createGlobalStyle`, and `createStylish`;
- Theme, token, Stylish, responsive, multi-instance, CSS variable, and SSR extraction utilities;
- Light/dark themes and provider-bound feedback instances for antdv-next.

## 1.0.0-rc.1

The current release candidate includes:

- Vue 3 `ThemeProvider` and `StyleProvider` components;
- `createStyles`, `createStaticStyles`, `createGlobalStyle`, and `createStylish`;
- Theme, token, Stylish, and responsive composables;
- Multi-instance, CSS variable, transformer, and SSR extraction utilities;
- Light/dark themes and provider-bound feedback instances for antdv-next.

Full release history will be mirrored from repository releases when versions are published.
