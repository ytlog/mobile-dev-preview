import { execFile, spawn } from 'node:child_process'
import { accessSync, constants, statSync } from 'node:fs'
import { delimiter, isAbsolute, join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { promisify } from 'node:util'
import { managedIOSPython, managedPaths } from './tool-paths.js'

const exec = promisify(execFile)
export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

export function executable(command) {
  if (!command) return undefined
  const suffixes = process.platform === 'win32' && !/\.exe$/i.test(command) ? ['.exe', ''] : ['']
  const dirs = isAbsolute(command) ? [null] : (process.env.PATH || '').split(delimiter)
  for (const dir of dirs) {
    if (dir === '') continue
    for (const suffix of suffixes) {
      const path = dir === null ? command + suffix : resolve(dir, command + suffix)
      try {
        if (!statSync(path, { throwIfNoEntry: false })?.isFile()) continue
        if (process.platform !== 'win32') accessSync(path, constants.X_OK)
        return path
      } catch {}
    }
  }
}

export function adbPath(config) {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT ||
    (process.platform === 'darwin' ? join(homedir(), 'Library', 'Android', 'sdk') :
      process.platform === 'win32' ? join(process.env.LOCALAPPDATA || homedir(), 'Android', 'Sdk') :
        join(homedir(), 'Android', 'Sdk'))
  return executable(config.adbPath) || executable('adb') || executable(join(sdk, 'platform-tools', 'adb')) ||
    (process.platform === 'darwin' && (executable('/opt/homebrew/bin/adb') || executable('/usr/local/bin/adb'))) ||
    executable(managedPaths(config).adb)
}

export function iosTool(config) {
  const explicit = executable(config.pymobiledevice3Path)
  if (explicit) return { file: explicit, prefix: [] }
  const managed = executable(managedIOSPython(config))
  if (managed) return { file: managed, prefix: ['-I', '-m', 'pymobiledevice3'] }
  const direct = executable('pymobiledevice3')
  if (direct) return { file: direct, prefix: [] }
  const python = executable(config.pythonPath)
  if (python) return { file: python, prefix: ['-m', 'pymobiledevice3'] }
}

export function goIosPath(config) {
  return executable(config.goIosPath) || executable('ios') || executable(managedPaths(config).goIos)
}

export function ffmpegPath(config) {
  return executable(config.ffmpegPath) || executable(managedPaths(config).ffmpeg) || executable('ffmpeg')
}

export function command(file, args, options = {}) {
  return exec(file, args, { timeout: 8000, maxBuffer: 1024 * 1024, windowsHide: true, ...options })
}

export function childProcess(file, args, stdio = ['ignore', 'pipe', 'pipe']) {
  const child = spawn(file, args, { stdio, windowsHide: true })
  let output = ''
  let failed
  const append = (chunk) => { output = (output + chunk.toString()).slice(-4000) }
  child.stderr?.on('data', append)
  // Commands with binary stdout use a separate piping path.
  if (stdio[0] === 'ignore') child.stdout?.on('data', append)
  child.on('error', (error) => { failed = error })
  const stopped = new Promise(resolve => child.once('close', resolve))
  return {
    child, stopped, output: () => failed?.message || output.trim(),
    get ended() { return !!failed || child.exitCode !== null || child.signalCode !== null },
    stop() {
      if (child.exitCode === null && child.signalCode === null) child.kill()
    },
  }
}
