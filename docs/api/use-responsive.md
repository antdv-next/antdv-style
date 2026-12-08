# useResponsive

基于 `window.matchMedia` 的响应式断点状态。

<ResponsiveDemo />

<ThemeVariantsDemo variant="responsive" />

## 签名

```typescript
function useResponsive(): ResponsiveState
```

返回一个响应式对象，随视口尺寸变化自动更新。

## 返回值

```typescript
interface ResponsiveState {
  // 标准断点
  xs: boolean      // max-width（≤ xsMax — 移动端竖屏）
  sm: boolean      // min-width（≥ 576px）
  md: boolean      // min-width（≥ 768px）
  lg: boolean      // min-width（≥ 992px）
  xl: boolean      // min-width（≥ 1200px）
  xxl: boolean     // min-width（≥ 1600px）
  xxxl: boolean    // min-width（≥ 1920px）

  // 设备别名
  mobile: boolean   // 与 xs 相同的媒体查询
  tablet: boolean   // 与 md 相同的媒体查询
  laptop: boolean   // 与 lg 相同的媒体查询
  desktop: boolean  // 与 xxl 相同的媒体查询
}
```

在 1024px 宽的屏幕上：`xs=false`、`sm=true`、`md=true`、`lg=true`、`xl=false`、`xxl=false`、`xxxl=false`。

## 示例

```vue
<script setup>
import { useResponsive } from 'antdv-style'

const responsive = useResponsive()
</script>

<template>
  <div v-if="responsive.mobile">移动端布局</div>
  <div v-else-if="responsive.lg">桌面端布局</div>
  <div v-else>平板布局</div>
</template>
```

## 注意事项

- 读取最近的 antdv-next `ConfigProvider`（包括 `ThemeProvider` 内部配置）的 `screenXSMax`、`screenSM` 至 `screenXXL` Token，并响应配置变更。上面的数值为默认值。
- 相同断点配置共享 `matchMedia` 监听器，不同配置相互隔离；最后一个订阅者卸载后清理监听器。
- **不**需要 `<ThemeProvider>`。
- SSR 安全：当 `window.matchMedia` 不可用时，断点值默认为 `false`。
