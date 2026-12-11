import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { build } from 'esbuild'

test('the preview client bundles with a host that exports no icons', async () => {
  await build({
    entryPoints: [fileURLToPath(new URL('../src/client/index.jsx', import.meta.url))],
    bundle: true,
    write: false,
    platform: 'browser',
    external: ['react'],
    plugins: [{
      name: 'host-without-icons',
      setup(builder) {
        builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, ({ path }) => ({
          path, namespace: 'test-host',
        }))
        builder.onLoad({ filter: /.*/, namespace: 'test-host' }, () => ({
          contents: 'export const Button = null, Input = null, Menu = null, StateDot = null, Tooltip = null, formatQuoteText = null',
        }))
      },
    }],
  })
})
