import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

export const PLATFORM_TOOLS_VERSION = '37.0.3'
export const SCRCPY_VERSION = '5.0.1'
export const SCRCPY_SHA256 = '764eb6f79811d5211fe9df341120882ba9994c7a61b897d7bf3fb662e53bc536'
export const PMD3_VERSION = '11.75.0'

export function managedPaths(config = {}) {
  const root = resolve(config.toolsDir || process.env.DSH_MOBILE_TOOLS_DIR ||
    join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'mobile-dev-preview', 'tools'))
  const adbDirectory = join(root, 'platform-tools-' + PLATFORM_TOOLS_VERSION)
  const suffix = process.platform === 'win32' ? '.exe' : ''
  return {
    root,
    adbDirectory,
    adb: join(adbDirectory, 'adb' + suffix),
    scrcpy: join(root, 'scrcpy-server-v' + SCRCPY_VERSION),
    iosMarker: join(root, 'pymobiledevice3-' + PMD3_VERSION + '.txt'),
    uv: join(root, 'uv' + suffix),
    goIos: join(root, 'ios' + suffix),
    ffmpeg: join(root, 'ffmpeg' + suffix),
  }
}

export function venvPython(directory) {
  return process.platform === 'win32' ? join(directory, 'Scripts', 'python.exe') : join(directory, 'bin', 'python')
}

export function managedIOSPython(config) {
  const paths = managedPaths(config)
  try {
    const directory = readFileSync(paths.iosMarker, 'utf8').trim()
    if (/^pmd3-[a-z0-9_-]+$/i.test(directory)) return venvPython(join(paths.root, directory))
  } catch {}
}
