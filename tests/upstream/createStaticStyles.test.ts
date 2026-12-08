/**
 * Ported from upstream antd-style: tests/functions/createStaticStyles.test.tsx
 * https://github.com/ant-design/antd-style/blob/master/tests/functions/createStaticStyles.test.tsx
 */
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import {
  createStaticStyles,
  createStaticStylesFactory,
  cssVar,
  cx,
  responsive,
  staticStylesCache,
} from '../../src'
import { compact } from './helpers'

const registered = (className: string) => compact(staticStylesCache.registered[className] ?? '')

describe('createStaticStyles', () => {
  describe('basics', () => {
    it('returns a styles object', () => {
      const styles = createStaticStyles(({ css }) => ({
        container: css`
          display: flex;
        `,
      }))

      expect(typeof styles.container).toBe('string')
      expect(Object.keys(styles)).toEqual(['container'])
    })

    it('generates a valid class name', () => {
      const styles = createStaticStyles(({ css }) => ({
        box: css`
          padding: 16px;
          margin: 8px;
        `,
      }))

      expect(styles.box.length).toBeGreaterThan(0)
      expect(registered(styles.box)).toBe('padding:16px;margin:8px;')
    })
  })

  describe('cssVar', () => {
    it('produces CSS variables', () => {
      const styles = createStaticStyles(({ css, cssVar }) => ({
        themed: css`
          background: ${cssVar.colorBgContainer};
          color: ${cssVar.colorText};
        `,
      }))

      expect(registered(styles.themed)).toBe(
        'background:var(--ant-color-bg-container);color:var(--ant-color-text);',
      )
    })

    it('covers the antd tokens', () => {
      expect(cssVar.colorPrimary).toBe('var(--ant-color-primary)')
      expect(cssVar.colorBgContainer).toBe('var(--ant-color-bg-container)')
      expect(cssVar.borderRadius).toBe('var(--ant-border-radius)')
    })

    it('handles tokens that end in a number', () => {
      expect(cssVar.yellow1).toBe('var(--ant-yellow-1)')
      expect(cssVar.blue10).toBe('var(--ant-blue-10)')
      expect(cssVar.red5).toBe('var(--ant-red-5)')
    })

    it('keeps camelCase keys and has no kebab-case ones', () => {
      const keys = Object.keys(cssVar)

      expect(keys.filter(key => key.includes('-'))).toHaveLength(0)
      expect(keys).toContain('yellow1')
      expect(keys).toContain('colorPrimary')
      expect(keys).not.toContain('yellow-1')
      expect(keys).not.toContain('color-primary')
    })
  })

  describe('responsive', () => {
    it('produces media queries', () => {
      const styles = createStaticStyles(({ css, responsive }) => ({
        layout: css`
          display: flex;
          ${responsive.md} {
            flex-direction: column;
          }
        `,
      }))

      expect(registered(styles.layout)).toBe(
        'display:flex;@media (max-width:767.98px){flex-direction:column;}',
      )
    })

    it('has every breakpoint', () => {
      for (const key of ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const) {
        expect(responsive[key]).toContain('@media')
      }
    })

    it('has the device aliases', () => {
      expect(responsive.mobile).toBe(responsive.xs)
      expect(responsive.tablet).toBe(responsive.md)
      expect(responsive.laptop).toBe(responsive.lg)
      expect(responsive.desktop).toBe(responsive.xxl)
    })
  })

  describe('cx', () => {
    it('merges styles into a single class name', () => {
      const styles = createStaticStyles(({ css, cx }) => {
        const text = css`
          color: red;
        `
        const secondary = css`
          font-size: 12px;
        `
        return { text, secondary, combined: cx(text, secondary) }
      })

      expect(styles.text.split(' ')).toHaveLength(1)
      expect(styles.secondary.split(' ')).toHaveLength(1)
      expect(styles.combined.split(' ').filter(Boolean)).toHaveLength(1)
      expect(registered(styles.combined).replace(/;+/g, ';')).toBe('color:red;font-size:12px;')
    })

    it('merges three or more styles', () => {
      const styles = createStaticStyles(({ css, cx }) => ({
        combined: cx(
          css`
            display: flex;
          `,
          css`
            color: blue;
          `,
          css`
            font-size: 14px;
          `,
        ),
      }))

      expect(styles.combined.split(' ').filter(Boolean)).toHaveLength(1)
    })

    it('the exported cx shares the cache and merges static styles too', () => {
      const styles = createStaticStyles(({ css }) => ({
        text: css`
          color: red;
        `,
        secondary: css`
          font-size: 12px;
        `,
      }))

      expect(cx(styles.text, styles.secondary).split(' ').filter(Boolean)).toHaveLength(1)
    })
  })

  describe('rendering', () => {
    it('works in a component, sharing class names', () => {
      const styles = createStaticStyles(({ css, cssVar }) => ({
        shared: css`
          padding: 16px;
          background: ${cssVar.colorBgContainer};
        `,
        bold: css`
          font-weight: bold;
        `,
      }))
      const wrapper = mount(() => h('div', { class: cx(styles.shared, styles.bold) }, [
        h('span', { class: styles.shared }, 'A'),
        h('span', { class: styles.shared }, 'B'),
      ]))
      const spans = wrapper.findAll('span')

      expect(spans[0].attributes('class')).toBe(spans[1].attributes('class'))
      expect(wrapper.find('div').classes()).toHaveLength(1)
    })
  })

  describe('createStaticStylesFactory', () => {
    it('a custom prefix falls back to the ant variables', () => {
      const { cssVar } = createStaticStylesFactory({ prefix: 'my-app' })

      expect(cssVar.colorPrimary).toBe('var(--my-app-color-primary, var(--ant-color-primary))')
      expect(cssVar.colorBgContainer).toBe(
        'var(--my-app-color-bg-container, var(--ant-color-bg-container))',
      )
      expect(cssVar.paddingLG).toBe('var(--my-app-padding-lg, var(--ant-padding-lg))')
    })

    it('a custom instance creates styles', () => {
      const { createStaticStyles } = createStaticStylesFactory({ prefix: 'custom' })
      const styles = createStaticStyles(({ css, cssVar }) => ({
        container: css`
          background: ${cssVar.colorBgContainer};
        `,
      }))

      expect(typeof styles.container).toBe('string')
      expect(registered(styles.container)).toBe(
        'background:var(--custom-color-bg-container,var(--ant-color-bg-container));',
      )
    })

    it('the default prefix is ant, without a fallback', () => {
      const { cssVar } = createStaticStylesFactory()

      expect(cssVar.colorPrimary).toBe('var(--ant-color-primary)')
    })
  })

  describe('staticStylesCache', () => {
    it('records the styles of factory instances created without a cache', () => {
      const { createStaticStyles } = createStaticStylesFactory({ prefix: 'cache-probe' })
      const styles = createStaticStyles(({ css }) => ({
        probe: css`
          outline-offset: 7px;
        `,
      }))
      const hash = styles.probe.slice(staticStylesCache.key.length + 1)

      expect(styles.probe.startsWith(`${staticStylesCache.key}-`)).toBe(true)
      expect(staticStylesCache.inserted[hash]).toBeDefined()
      expect(staticStylesCache.registered[styles.probe]).toContain('outline-offset: 7px')
    })
  })
})
