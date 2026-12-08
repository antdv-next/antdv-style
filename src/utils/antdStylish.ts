import type { EmotionInstance } from '../core'
import type { AntdStylish, AntdToken } from '../types'

/**
 * Built-in antd stylish presets (upstream `src/stylish/button.ts`).
 * Returns class names because the Vue `css()` helper yields a class, not SerializedStyles.
 */
export function createAntdStylish(css: EmotionInstance['css'], token: AntdToken): AntdStylish {
  return {
    buttonDefaultHover: css({
      backgroundColor: token.colorBgContainer,
      border: `1px solid ${token.colorBorder}`,
      cursor: 'pointer',
      ':hover': {
        color: token.colorPrimaryHover,
        borderColor: token.colorPrimaryHover,
      },
      ':active': {
        color: token.colorPrimaryActive,
        borderColor: token.colorPrimaryActive,
      },
    }),
  }
}
