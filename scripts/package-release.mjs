import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const readJson = async path => JSON.parse(await readFile(join(root, path), 'utf8'))
const manifest = await readJson('package.json')
const lock = await readJson('package-lock.json')
const npm = process.env.npm_execpath

if (!npm) throw new Error('Run this script with npm run release:pack.')
if (lock.version !== manifest.version || lock.packages[''].version !== manifest.version) {
  throw new Error('The package and lockfile versions must match.')
}

const required = [
  'package.json',
  'LICENSE',
  'THIRD_PARTY_NOTICES.md',
  'CHANGELOG.md',
  'docs/advanced.md',
  'docs/advanced.zh-CN.md',
  'docs/releasing.md',
  'assets/screenshots/android-annotation-dark.png',
  'assets/screenshots/android-annotation-light.png',
  'assets/screenshots/ios-annotation-light.png',
  manifest.main,
  manifest.exports['./client'],
  manifest.dsh.bundle.patch,
  manifest.icon,
]
for (const language of ['en', 'zh']) {
  const localePath = `locale/${language}.json`
  const { meta } = await readJson(localePath)
  if (!meta?.title?.trim() || !meta.description?.trim() || !meta.detail) {
    throw new Error(`Missing plugin display metadata in ${localePath}.`)
  }
  required.push(localePath, meta.detail)
}

const output = join(root, 'dist', 'release')
await mkdir(output, { recursive: true })
const staging = await mkdtemp(join(output, '.pack-'))

try {
  const [pack] = JSON.parse(execFileSync(process.execPath, [
    npm, 'pack', '--json', '--ignore-scripts=false', '--pack-destination', staging,
  ], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }))
  const filename = `${manifest.name}-${manifest.version}.tgz`
  if (pack.filename !== filename) throw new Error(`Unexpected package filename ${pack.filename}.`)

  const files = new Set(pack.files.map(file => file.path))
  for (const path of required) {
    if (!files.has(path.replace(/^\.\//u, ''))) {
      throw new Error(`The package is missing ${path}.`)
    }
  }

  const archive = join(staging, filename)
  const sha256 = createHash('sha256').update(await readFile(archive)).digest('hex')
  const checksum = filename + '.sha256'
  await writeFile(join(staging, checksum), `${sha256}  ${filename}\n`)
  await rename(archive, join(output, filename))
  await rename(join(staging, checksum), join(output, checksum))
  console.log(`dist/release/${filename}\ndist/release/${checksum}`)
} finally {
  await rm(staging, { force: true, recursive: true })
}
