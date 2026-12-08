import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const mock = fileURLToPath(new URL('./src/__mocks__/antdv-next.ts', import.meta.url))

export default defineConfig({
  test: {
    projects: [
      'packages/*/vitest.config.ts',
      {
        test: {
          name: 'antdv-style',
          globals: true,
          environment: 'happy-dom',
          include: ['src/**/*.test.ts'],
          alias: [
            { find: 'antdv-next/dist/config-provider/context', replacement: mock },
            { find: 'antdv-next', replacement: mock },
          ],
        },
      },
      {
        // Behaviour ported from upstream antd-style's tests, run against the real antdv-next.
        test: {
          name: 'upstream-parity',
          globals: true,
          environment: 'happy-dom',
          include: ['tests/upstream/**/*.test.ts'],
          server: { deps: { inline: [/antdv-next/, /@v-c\//, /dayjs/] } },
        },
      },
      {
        test: {
          name: 'workspace',
          environment: 'node',
          include: ['tests/**/*.test.ts'],
          exclude: ['tests/upstream/**'],
        },
      },
    ],
  },
})
