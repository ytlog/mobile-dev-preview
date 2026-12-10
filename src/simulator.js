import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { command, executable } from './process.js'

const XCRUN = '/usr/bin/xcrun'
const IOS_RUNTIME = /^com\.apple\.CoreSimulator\.SimRuntime\.iOS-(\d+(?:-\d+)*)$/u
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/iu

export function bootedIosSimulators(inventory) {
  return Object.entries(inventory.devices ?? {}).flatMap(([runtime, devices]) => {
    const version = runtime.match(IOS_RUNTIME)?.[1].replaceAll('-', '.')
    if (!version || !Array.isArray(devices)) return []
    return devices.flatMap(device => {
      if (device.state !== 'Booted' || device.isAvailable === false ||
          !UUID.test(device.udid) || typeof device.name !== 'string') return []
      return [{
        id: 'ios-simulator:' + device.udid, serial: device.udid, name: device.name + ' 模拟器',
        version, platform: 'ios', simulator: true, state: 'device',
      }]
    })
  })
}

export async function simulatorDevices() {
  if (process.platform !== 'darwin' || !executable(XCRUN)) return []
  try {
    const { stdout } = await command(XCRUN, ['simctl', 'list', 'devices', 'booted', '--json'], { timeout: 3000 })
    return bootedIosSimulators(JSON.parse(stdout))
  } catch {
    // Macs without a configured Xcode or runtime can still use physical devices.
    return []
  }
}

export function startSimulator(device) {
  return {
    mode: 'simulator',
    async screenshot(signal) {
      const directory = await mkdtemp(join(tmpdir(), 'dsh-simulator-'))
      const picture = join(directory, 'screen.png')
      try {
        await command(XCRUN, ['simctl', 'io', device.serial, 'screenshot', '--type=png', picture],
          { signal, timeout: 4500 })
        return await readFile(picture, { signal })
      } catch {
        signal.throwIfAborted()
        throw new Error('无法读取 iOS 模拟器画面。请确认模拟器仍在运行。')
      } finally { await rm(directory, { recursive: true, force: true }) }
    },
    close() {},
  }
}
