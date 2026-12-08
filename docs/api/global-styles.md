# createGlobalStyle

<RuntimeCapabilitiesDemo variant="global" />

注入响应式全局 CSS，当主题变化时自动更新。

## 签名

```typescript
// 工厂函数写法
function createGlobalStyle(
  factory: (utils: GlobalStyleUtils) => Record<string, unknown> | string | void
): GlobalStyleHook

// 模板字符串写法，与 antd-style 一致
function createGlobalStyle<P extends object>(
  strings: TemplateStringsArray,
  ...interpolations: Array<Interpolation<GlobalStyleUtils & P>>
): GlobalStyleHook<P>
```

`createGlobalStyle` 的返回值既是 composable，也是组件：在 `setup` 中调用它，或在模板中渲染它（`<Global />`），都会激活样式。样式会注入当前 Emotion 引擎的容器（默认 `<head>`），并遵循其 nonce、insertion point 与 Stylis 配置；组件卸载时会移除对应样式。

## 工厂函数参数

`factory` 与模板中的插值函数接收与 `createStyles` 相同的 `utils` 对象，并额外带有 `theme`：

| 属性 | 类型 | 描述 |
|----------|------|-------------|
| `token` | `Theme` | 完整的设计 Token 对象 |
| `theme` | `Theme` | 与 `token` 相同，对应 antd-style 的 `p.theme` |
| `css` | `(styles: object) => string` | Emotion css 辅助函数 |
| `cx` | `(...args) => string` | 合并 class name |
| `prefixCls` | `string` | 组件 class 前缀 |
| `iconPrefixCls` | `string` | 图标 class 前缀 |
| `isDarkMode` | `boolean` | 是否处于暗色模式 |
| `appearance` | `Appearance` | 当前外观（内置 `'light'` / `'dark'`，也支持自定义值） |
| `responsive` | `ResponsiveUtil` | 基于当前主题断点的响应式媒体查询辅助工具 |
| `stylish` | `object` | 共享的 Stylish 预设 |
| `cssVar` | `Record<string, string>` | CSS 变量映射 |

工厂函数应返回选择器到样式的映射（`Record<string, StyleObject>`）或原始 CSS 字符串。

## 示例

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

### 模板字符串与组件写法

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

以组件渲染时，传入的 attrs 会合并进插值参数；以 composable 调用时可以传入对象或 getter：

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

## 注意事项

- 同一引擎内，主 Emotion 样式表（`css` / `createStyles` / `injectGlobal`）在前，
  `createGlobalStyle` 的独立样式表按 hook 挂载顺序排列在后。相同优先级的规则依此覆盖，
  不按普通 class 与 global 工厂的交错调用顺序排列。`insertionPoint` 控制该引擎的位置，
  不会倒置 hook 顺序；SSR 提取、水合与纯客户端渲染遵循相同规则。
- 工厂初始或暂时返回 `undefined` 时仍保留顺序位置；更新不会移动该位置，卸载再挂载则取得新的位置。
- 可以不包裹 `<ThemeProvider>` 使用，此时 Token 取自最近的 antdv-next `ConfigProvider`（或默认主题）。
- 该 composable 会在主题变化时响应式地重新注入样式。
- 在 SSR 环境中，样式通过 Emotion 缓存注入，以支持服务端样式提取。
