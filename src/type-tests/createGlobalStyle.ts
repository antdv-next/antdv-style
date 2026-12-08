import { h } from 'vue'
import { createGlobalStyle, createInstance } from '../index'

// Factory form: destructured utils, plus `theme` as an alias of the merged token.
const useFactoryGlobal = createGlobalStyle(({ token, theme, cssVar, isDarkMode }) => ({
  body: {
    color: token.colorText,
    background: isDarkMode ? theme.colorBgLayout : cssVar.colorBgLayout,
  },
}))
useFactoryGlobal()

// Tagged template form with theme interpolations, as in upstream antd-style.
const Global = createGlobalStyle`
  body {
    color: ${p => p.theme.colorText};
    font-size: ${p => p.token.fontSize}px;
  }
`
Global()
h(Global)

// Extra props flow into the interpolations of the template form.
const Sized = createGlobalStyle<{ gap: number }>`
  .stack > * + * {
    margin-top: ${p => p.gap}px;
  }
`
Sized({ gap: 8 })
Sized(() => ({ gap: 8 }))
h(Sized, { gap: 8 })
// @ts-expect-error gap must be a number.
Sized({ gap: '8' })

// Instances type `theme` with their custom token.
interface BrandToken {
  brandColor: string
}
const brand = createInstance<BrandToken>({ customToken: { brandColor: '#1677ff' } })
void brand.createGlobalStyle`
  a {
    color: ${p => p.theme.brandColor};
  }
`
brand.createGlobalStyle(({ theme }) => {
  // @ts-expect-error unknown custom token.
  void theme.missingBrandToken
  return { a: { color: theme.brandColor } }
})
