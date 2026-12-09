# 更新日志

## 1.1.1

- `@antdv-next/cssinjs` 依赖升级到 `^1.2.1`，与 antdv-next 1.8.5 使用的版本一致；
- 搭配 antdv-next 1.8.5 及以上版本时，`createStyles` 等拿到的 `iconPrefixCls` 会跟随外层
  `ConfigProvider` 的设置（更早的 antdv-next 没有把它写入配置上下文，始终是默认值）。

## 1.1.0

与上游 antd-style 的行为对齐：

- `createStyles`、`createGlobalStyle`、`createStylish`、`useTheme`、`useThemeMode`、
  `useAntdToken`、`useAntdTheme`、`useAntdStylish` 不再要求 `ThemeProvider`：
  没有 Provider 时回退到最近的 antdv-next `ConfigProvider`（或默认主题），不再抛出错误；
- `createGlobalStyle` 支持模板字符串写法与 `p.theme` 插值，返回值可以作为组件渲染（`<Global />`）；
- `useResponsive` 新增 `xxxl` 断点；
- `cssVar` 代理可以枚举（`Object.keys(cssVar)`），并且不再把 Symbol 与内部探测属性当作 Token；
- ThemeProvider：`theme.token` 中的种子 Token 不再覆盖算法派生的结果（暗色模式下
  `colorPrimary` 等取值随之修正）；`defaultAppearance` 只作用于首次渲染，挂载后由主题模式决定；
  主题模式或系统偏好变化会丢弃此前的 `setAppearance()` 手动值。

## 1.0.0

`antdv-style` 首个正式版本，提供稳定的 Vue 3 CSS-in-JS 运行时能力：

- Vue 3 `ThemeProvider` 与 `StyleProvider`；
- `createStyles`、`createStaticStyles`、`createGlobalStyle` 和 `createStylish`；
- 主题、Token、Stylish、响应式、多实例、CSS 变量与 SSR 抽取工具；
- 面向 antdv-next 的亮暗主题和静态反馈实例集成。

## 1.0.0-rc.1

当前候选版本提供：

- Vue 3 `ThemeProvider` 与 `StyleProvider`；
- `createStyles`、`createStaticStyles`、`createGlobalStyle` 和 `createStylish`；
- 主题、Token、Stylish 与响应式 composable；
- 多实例、CSS 变量、样式转换与 SSR 抽取工具；
- 面向 antdv-next 的亮暗主题和静态反馈实例集成。

完整发布记录将在版本发布时同步到仓库 Release 与本页面。
