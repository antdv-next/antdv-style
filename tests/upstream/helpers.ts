import { mount } from '@vue/test-utils'
import { defineComponent, h, type VNode } from 'vue'
import type { EmotionInstance } from '../../src'

type Wrap = (children: () => VNode) => VNode

/** Vue counterpart of React Testing Library's `renderHook`. */
export function renderComposable<T>(use: () => T, wrap?: Wrap) {
  let result!: T
  const Consumer = defineComponent({
    setup() {
      result = use()
      return () => h('div')
    },
  })
  const wrapper = mount(() => (wrap ? wrap(() => h(Consumer)) : h(Consumer)))
  return { result, wrapper }
}

/** Drop insignificant whitespace so template and object styles compare alike. */
export function compact(css: string): string {
  return css.replace(/\s*([{}:;,])\s*/g, '$1').replace(/\s+/g, ' ').trim()
}

/** Serialized declarations behind a generated class name, whitespace-compacted. */
export function cssOf(manager: EmotionInstance, className: string): string {
  const css = manager.cache.registered[className]
  if (css === undefined) throw new Error(`No styles registered for "${className}"`)
  return compact(css)
}

/** Every rule the engine has inserted so far, including global styles. */
export function allCss(manager: EmotionInstance): string {
  const sheets = Array.from(document.querySelectorAll<HTMLStyleElement>('style[data-emotion]'))
    .filter(tag => (tag.getAttribute('data-emotion') ?? '').startsWith(manager.cache.key))
  return compact(sheets.map(tag => tag.textContent ?? '').join(''))
}
