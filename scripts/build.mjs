import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = new URL('../', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('package.json', root), 'utf8'))
const result = await build({
  entryPoints: [fileURLToPath(new URL('src/client/index.jsx', root))],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  external: manifest.dsh.client.external,
})
await mkdir(new URL('dist/', root), { recursive: true })
const source = result.outputFiles[0].text
await writeFile(new URL('dist/client.js', root),
  'window.__ModuleLoader__.load({ id: ' + JSON.stringify(manifest.name)
  + ', factory(require) {\nconst module = { exports: {} }; const exports = module.exports;\n'
  + source + '\nreturn module.exports;\n} });\n')
