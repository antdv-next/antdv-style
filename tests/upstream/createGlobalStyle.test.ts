/**
 * Ported from upstream antd-style: tests/functions/createGlobalStyle.test.tsx
 * https://github.com/ant-design/antd-style/blob/master/tests/functions/createGlobalStyle.test.tsx
 */
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import { ThemeProvider, createGlobalStyle, styleManager } from '../../src'
import { allCss } from './helpers'

describe('createGlobalStyle', () => {
  it('global styles', () => {
    const Global = createGlobalStyle`
      .some-class {
        color: rgb(255, 192, 203);
      }
    `
    const wrapper = mount(() => h('div', [
      h('div', { class: 'some-class' }, 'pink txt'),
      h(Global),
    ]), { attachTo: document.body })

    expect(allCss(styleManager)).toContain('.some-class{color:rgb(255,192,203);}')
    expect(wrapper.find('.some-class').text()).toBe('pink txt')
    wrapper.unmount()
  })

  it('reads the theme inside a ThemeProvider', () => {
    const Global = createGlobalStyle`
      .themed-class {
        color: ${p => p.theme.colorPrimary};
        outline-color: ${p => (p.theme as unknown as { customOutline: string }).customOutline};
      }
    `
    const wrapper = mount(() => h(
      ThemeProvider,
      { customToken: { customOutline: '#c956df' } },
      () => [h('div', { class: 'themed-class' }, 'themed txt'), h(Global)],
    ), { attachTo: document.body })

    expect(allCss(styleManager)).toContain('.themed-class{color:#1677ff;outline-color:#c956df;}')
    wrapper.unmount()
  })

  it('gets the token without a ThemeProvider', () => {
    const Global = createGlobalStyle`
      .bare-class {
        color: ${p => p.theme.colorPrimary};
      }
    `
    const wrapper = mount(() => h('div', [
      h('div', { class: 'bare-class' }, 'bare txt'),
      h(Global),
    ]), { attachTo: document.body })

    expect(allCss(styleManager)).toContain('.bare-class{color:#1677ff;}')
    wrapper.unmount()
  })

  it('removes the styles again on unmount', () => {
    const Global = createGlobalStyle`
      .transient-class {
        color: rgb(1, 2, 3);
      }
    `
    const wrapper = mount(() => h(Global), { attachTo: document.body })
    expect(allCss(styleManager)).toContain('.transient-class')

    wrapper.unmount()
    expect(allCss(styleManager)).not.toContain('.transient-class')
  })
})
