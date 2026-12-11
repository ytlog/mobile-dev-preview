import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { chmod, mkdir, mkdtemp, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { devNull, homedir } from 'node:os'
import { basename, join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { scrcpyServer } from './android.js'
import { iphoneDevices } from './ios.js'
import { adbPath, command, executable, ffmpegPath, goIosPath, iosTool } from './process.js'
import { setupAssets } from './setup-assets.js'
import { managedIOSPython, managedPaths, PLATFORM_TOOLS_VERSION, PMD3_VERSION,
  SCRCPY_SHA256, SCRCPY_VERSION, venvPython } from './tool-paths.js'

// These fixed Google archives match the official channel-0 SDK repository metadata.
const ANDROID_ARCHIVES = {
  darwin: ['darwin', 'df21339b9371fef9b19264404338dc686f59a88a1dce634b963da344909001d6'],
  win32: ['win', '89d108360a3bf2924d3bea837239edaccc22fd6ff5befd3787c4348a9fe4f09d'],
}
const WINDOWS_PAGES = {
  androidDrivers: 'ms-settings:windowsupdate-optionalupdates',
  appleDevices: 'ms-windows-store://pdp/?ProductId=9NP83LWLPZ9K',
}
const ASSETS = setupAssets[`${process.platform}-${process.arch}`] || {}

function archiveTool() {
  if (process.platform === 'darwin') {
    const file = executable('/usr/bin/ditto')
    return file && { file, args: (zip, output) => ['-x', '-k', zip, output] }
  }
  if (process.platform === 'win32') {
    const file = executable(join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'))
    return file && { file, args: (zip, output) => ['-xf', zip, '-C', output] }
  }
}

async function download(url, expectedHash, destination, signal, limit = 32 * 1024 * 1024) {
  try {
    const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(120000)]) })
    if (!response.ok || !response.body) {
      await response.body?.cancel()
      throw new Error('download failed')
    }
    let bytes = 0
    const hash = createHash('sha256')
    const validate = new Transform({
      transform(chunk, encoding, callback) {
        bytes += chunk.length
        if (bytes > limit) return callback(new Error('archive too large'))
        hash.update(chunk)
        callback(null, chunk)
      },
    })
    await pipeline(Readable.fromWeb(response.body), validate, createWriteStream(destination, { flags: 'wx' }), { signal })
    if (hash.digest('hex') !== expectedHash) throw new Error('checksum mismatch')
  } catch {
    signal.throwIfAborted()
    throw new Error('下载或校验失败，请重试。')
  }
}

async function installAndroid(config, paths, signal) {
  const archive = ANDROID_ARCHIVES[process.platform]
  const unpack = archiveTool()
  const needsAdb = !adbPath(config)
  const needsScrcpy = !scrcpyServer(config)
  if (!needsAdb && !needsScrcpy) return
  if (needsAdb && (!archive || !unpack)) throw new Error('此系统缺少可用的解包工具，请手动安装 Android SDK Platform-Tools。')
  await mkdir(paths.root, { recursive: true })
  const staging = await mkdtemp(join(paths.root, 'android-'))
  try {
    if (needsAdb) {
      const zip = join(staging, 'platform-tools.zip')
      await download('https://dl.google.com/android/repository/platform-tools_r' +
        PLATFORM_TOOLS_VERSION + '-' + archive[0] + '.zip', archive[1], zip, signal)
      await command(unpack.file, unpack.args(zip, staging), { signal, timeout: 20000 }).catch(() => {
        signal.throwIfAborted()
        throw new Error('无法解包 Android SDK Platform-Tools，请按手动步骤安装。')
      })
      const extracted = join(staging, 'platform-tools')
      const stagedAdb = executable(join(extracted, basename(paths.adb)))
      if (!stagedAdb) throw new Error('解包后找不到 adb。')
      await command(stagedAdb, ['version'], { signal }).catch(() => {
        signal.throwIfAborted()
        throw new Error('ADB 已解包，但无法运行。请核对系统架构或按手动步骤配置。')
      })
      await rename(extracted, paths.adbDirectory).catch(error => {
        if (!executable(paths.adb)) throw error
      })
    }
    if (needsScrcpy && !scrcpyServer(config)) {
      const server = join(staging, 'scrcpy-server')
      await download('https://github.com/Genymobile/scrcpy/releases/download/v' + SCRCPY_VERSION +
        '/scrcpy-server-v' + SCRCPY_VERSION, SCRCPY_SHA256, server, signal)
      await rename(server, paths.scrcpy)
    }
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
}

async function hasLibx264(file, signal) {
  if (!file) return false
  try {
    const { stdout } = await command(file, ['-hide_banner', '-encoders'], { signal, timeout: 5000 })
    return /\blibx264\s/.test(stdout)
  } catch {
    signal?.throwIfAborted()
    return false
  }
}

async function installBinary(kind, paths, signal) {
  const asset = ASSETS[kind]
  const unpack = archiveTool()
  if (!asset || !unpack) throw new Error('当前系统不支持自动安装此工具。')
  await mkdir(paths.root, { recursive: true })
  const staging = await mkdtemp(join(paths.root, kind + '-'))
  try {
    const archive = join(staging, 'tool.zip')
    await download(asset.url, asset.sha256, archive, signal, 48 * 1024 * 1024)
    try {
      await command(unpack.file, unpack.args(archive, staging), { signal, timeout: 30000 })
      let binary = join(staging, asset.binary)
      if (kind === 'ffmpeg') {
        const name = (await readdir(binary)).find(entry => entry.startsWith('ffmpeg-'))
        if (!name) throw new Error('missing FFmpeg executable')
        binary = join(binary, name)
      }
      if (process.platform !== 'win32') await chmod(binary, 0o755)
      if (kind === 'ffmpeg') {
        if (!await hasLibx264(binary, signal)) throw new Error('missing libx264 encoder')
      } else {
        await command(binary, ['--version'], { signal, timeout: 5000 })
      }
      signal.throwIfAborted()
      await rename(binary, paths[kind])
      return paths[kind]
    } catch {
      signal.throwIfAborted()
      throw new Error('工具安装失败，请重试。')
    }
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
}

const UV_OPTIONS = ['--no-config', '--no-progress', '--no-python-downloads']

function uvPath(paths) {
  return executable('uv') || executable(join(homedir(), '.local', 'bin', 'uv')) || executable(paths.uv)
}

async function usablePython(file, prefix) {
  if (!file || /[/\\]WindowsApps[/\\]/i.test(file)) return
  try {
    // On a Mac without developer tools, Apple's Python stub opens an installer dialog.
    if (process.platform === 'darwin' && file === '/usr/bin/python3') {
      await command('/usr/bin/xcode-select', ['-p'], { timeout: 1500 })
    }
    const { stdout } = await command(file, [...prefix, '-I', '-c',
      'import ensurepip,ssl,sys,venv; print(int(sys.version_info >= (3,9) and ssl.OPENSSL_VERSION.startswith("OpenSSL")))'], { timeout: 3500 })
    if (stdout.trim() === '1') return { file, prefix }
  } catch {}
}

async function findPython(config, uv) {
  const candidates = [config.pythonPath, 'python3', 'python', ...(process.platform === 'darwin'
    ? ['/opt/homebrew/bin/python3', '/usr/local/bin/python3'] : [])]
  const unique = new Set(candidates.map(executable))
  for (const candidate of unique) {
    const python = await usablePython(candidate, [])
    if (python) return python
  }
  if (process.platform === 'win32') {
    const python = await usablePython(executable('py'), ['-3'])
    if (python) return python
  }
  if (uv) {
    try {
      const { stdout } = await command(uv, [...UV_OPTIONS, 'python', 'find', '--system', '3.12'], { timeout: 4000 })
      return await usablePython(executable(stdout.trim()), [])
    } catch {}
  }
}

async function installIOS(paths, python, uv, signal) {
  if (!python && !uv) throw new Error('请先安装 Python 3.12，再重试。')
  await mkdir(paths.root, { recursive: true })
  const directory = await mkdtemp(join(paths.root, 'pmd3-'))
  const marker = join(directory, '.tool-location')
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^UV_/i.test(key))),
    UV_CACHE_DIR: join(paths.root, 'cache'),
    UV_PYTHON_INSTALL_DIR: join(paths.root, 'python'),
    PIP_CONFIG_FILE: devNull,
  }
  let published = false
  try {
    try {
      if (python) {
        await command(python.file, [...python.prefix, '-I', '-m', 'venv', directory], { signal, timeout: 45000 })
      } else {
        await command(uv, ['--no-config', '--no-progress', 'venv', '--managed-python',
          '--python', '3.12', directory], { signal, env, timeout: 180000 })
      }
    } catch {
      signal.throwIfAborted()
      throw new Error('创建 iPhone 工具环境失败。请检查 Python 和网络连接。')
    }
    const runtime = venvPython(directory)
    try {
      const requirement = 'pymobiledevice3==' + PMD3_VERSION
      if (uv) {
        await command(uv, [...UV_OPTIONS, 'pip', 'install', '--python', runtime,
          '--default-index', 'https://pypi.org/simple', requirement], { signal, env, timeout: 180000 })
      } else {
        await command(runtime, ['-I', '-m', 'pip', '--isolated', 'install', '--no-input',
          '--disable-pip-version-check', '--no-cache-dir', '--index-url',
          'https://pypi.org/simple', requirement], { signal, env, timeout: 180000 })
      }
      const { stdout } = await command(runtime, ['-I', '-m', 'pymobiledevice3', 'version'], { signal, timeout: 10000 })
      if (stdout.trim() !== PMD3_VERSION) throw new Error('unexpected version')
    } catch {
      signal.throwIfAborted()
      throw new Error('安装 iPhone 工具失败，请检查网络后重试。')
    }
    // Publish the verified venv's stable path only after Python and the CLI launched.
    signal.throwIfAborted()
    await writeFile(marker, basename(directory), { flag: 'wx', mode: 0o600 })
    await rename(marker, paths.iosMarker)
    published = true
  } finally {
    if (!published) await rm(directory, { recursive: true, force: true })
  }
}

async function prepareIphone(config, deviceId, signal) {
  const tool = iosTool(config)
  const version = await iosVersion(tool, signal)
  signal.throwIfAborted()
  if (!recentEnough(version)) throw new Error('请先安装 iPhone 预览工具。')
  const devices = await iphoneDevices(config, signal).catch(() => {
    signal.throwIfAborted()
    return []
  })
  const device = devices.find(entry => entry.usb && entry.id === deviceId)
  if (!device) throw new Error('请用 USB 连接并解锁 iPhone，然后点「信任」。')
  try {
    await command(tool.file, [...tool.prefix, 'mounter', 'auto-mount', '--udid=' + device.serial],
      { signal, timeout: 180000 })
  } catch (error) {
    signal.throwIfAborted()
    if (/developer[ _-]?mode/i.test(error.stderr || '')) throw new Error('请在 iPhone 上打开开发者模式。')
    throw new Error('无法准备 iPhone，请检查 USB 连接和网络后重试。')
  }
}

async function openWindowsPage(kind, signal) {
  if (process.platform !== 'win32') throw new Error('此页面仅适用于 Windows。')
  const powershell = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  const open = uri => command(powershell, ['-NoProfile', '-NonInteractive', '-Command',
    `Start-Process -FilePath '${uri}' -ErrorAction Stop`], { signal })
  try {
    await open(WINDOWS_PAGES[kind])
  } catch {
    signal.throwIfAborted()
    if (kind === 'appleDevices') {
      try { await open('https://apps.microsoft.com/detail/9np83lwlpz9k'); return } catch { signal.throwIfAborted() }
    }
    throw new Error('无法打开系统页面。')
  }
}

async function iosVersion(tool, signal) {
  if (!tool) return undefined
  try {
    const { stdout } = await command(tool.file, [...tool.prefix, 'version'], { signal, timeout: 4500 })
    return stdout.trim().match(/^\d+\.\d+\.\d+$/)?.[0]
  } catch {}
}

function recentEnough(version) {
  if (!version) return false
  const actual = version.split('.').map(Number)
  const supported = PMD3_VERSION.split('.').map(Number)
  const firstDifference = actual.findIndex((part, i) => part !== supported[i])
  return firstDifference < 0 || actual[firstDifference] > supported[firstDifference]
}

export function createSetup(config) {
  const paths = managedPaths(config)
  let job

  const actions = {
    android: signal => installAndroid(config, paths, signal),
    async ios(signal) {
      if (recentEnough(await iosVersion(iosTool(config)))) return
      if (executable(config.pymobiledevice3Path)) throw new Error('请先更新手动指定的 pymobiledevice3。')
      let uv = uvPath(paths)
      const python = await findPython(config, uv)
      if (!python && !uv && ASSETS.uv && archiveTool()) uv = await installBinary('uv', paths, signal)
      await installIOS(paths, python, uv, signal)
    },
    async goIos(signal) {
      if (!goIosPath(config)) await installBinary('goIos', paths, signal)
    },
    async ffmpeg(signal) {
      if (await hasLibx264(ffmpegPath(config), signal)) return
      if (executable(config.ffmpegPath)) throw new Error('已指定的 FFmpeg 不支持 H.264。')
      await installBinary('ffmpeg', paths, signal)
    },
    mount: (signal, deviceId) => prepareIphone(config, deviceId, signal),
    androidDrivers: signal => openWindowsPage('androidDrivers', signal),
    appleDevices: signal => openWindowsPage('appleDevices', signal),
  }

  async function report() {
    const adb = adbPath(config)
    const scrcpy = scrcpyServer(config)
    const tool = iosTool(config)
    const uv = uvPath(paths)
    const unpack = archiveTool()
    const goIos = goIosPath(config)
    const ffmpeg = ffmpegPath(config)
    const [version, h264, python] = await Promise.all([
      iosVersion(tool), hasLibx264(ffmpeg), uv || (ASSETS.uv && unpack) ? undefined : findPython(config),
    ])
    const iosReady = recentEnough(version)
    return {
      platform: process.platform,
      installing: job?.kind,
      android: {
        adb: adb ? (adb === paths.adb ? 'managed' : 'existing') : 'missing',
        scrcpy: scrcpy ? (scrcpy === paths.scrcpy ? 'managed' : 'existing') : 'missing',
        canInstall: (!adb || !scrcpy) && (!!adb || Boolean(ANDROID_ARCHIVES[process.platform] && unpack)),
      },
      ios: {
        tool: iosReady ? (tool.file === managedIOSPython(config) ? 'managed' : 'existing') : version ? 'outdated' : 'missing',
        version,
        canInstall: !iosReady && !executable(config.pymobiledevice3Path) && !!(python || uv || (ASSETS.uv && unpack)),
        canMount: iosReady,
        goIos: goIos ? (goIos === paths.goIos ? 'managed' : 'existing') : 'optional',
        ffmpeg: h264 ? (ffmpeg === paths.ffmpeg ? 'managed' : 'existing') : ffmpeg ? 'outdated' : 'optional',
        canInstallGoIos: !goIos && !!(ASSETS.goIos && unpack),
        canInstallFfmpeg: !h264 && !executable(config.ffmpegPath) && !!(ASSETS.ffmpeg && unpack),
      },
    }
  }

  async function run(kind, deviceId) {
    if (typeof kind !== 'string' || !Object.hasOwn(actions, kind)) throw new Error('不支持此环境操作。')
    if (job) throw new Error('正在配置环境，请等待当前安装完成。')
    const abort = new AbortController()
    const done = actions[kind](abort.signal, deviceId)
    job = { kind, abort, done }
    try { await done } finally { job = undefined }
    return report()
  }

  return {
    report, run,
    async close() {
      const active = job
      active?.abort.abort()
      await active?.done.catch(() => {})
    },
  }
}
