import { randomBytes } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { iphoneButtons } from './device-commands.js'
import { childProcess, command, executable, iosTool, sleep } from './process.js'

export async function iphoneDevices(config) {
  const tool = iosTool(config)
  if (tool) {
    const { stdout } = await command(tool.file, tool.prefix.concat(['usbmux', 'list', '--usb']))
    return JSON.parse(stdout).flatMap(info => {
      const serial = info.Identifier || info.UniqueDeviceID || info.UDID
      if (typeof serial !== 'string') return []
      return [{ id: 'ios:' + serial, serial, name: info.DeviceName || info.ProductType || 'iPhone',
        version: info.ProductVersion, platform: 'ios', state: 'device' }]
    })
  }
  const ios = executable(config.goIosPath) || executable('ios')
  if (!ios) return []
  const { stdout } = await command(ios, ['list'])
  const devices = JSON.parse(stdout).deviceList || []
  return devices.filter(serial => typeof serial === 'string').map(serial => ({
    id: 'ios:' + serial, serial, name: 'iPhone', platform: 'ios', state: 'device',
  }))
}

async function freePort() {
  const server = createServer()
  return await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(error => error ? reject(error) : resolve(port))
    })
  })
}

export async function iphoneScreenshot(device, config, signal) {
  const ios = executable(config.goIosPath) || executable('ios')
  if (!ios) throw new Error('截图备用需要 go-ios。请设置 DSH_MOBILE_GO_IOS。')
  const directory = await mkdtemp(join(tmpdir(), 'dsh-mobile-'))
  try {
    const path = join(directory, 'frame.png')
    await command(ios, ['screenshot', '--udid=' + device.serial, '--output=' + path], { signal })
    return await readFile(path)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

export async function startIphone(device, config, signal) {
  const tool = iosTool(config)
  if (!tool || (device.version && Number(device.version.split('.')[0]) < 27)) {
    return {
      mode: 'snapshot',
      screenshot: requestSignal => iphoneScreenshot(device, config, requestSignal),
      close() {},
    }
  }
  const port = await freePort()
  const password = randomBytes(24).toString('hex')
  const authorization = 'Basic ' + Buffer.from('dsh:' + password).toString('base64')
  signal.throwIfAborted()
  const processHandle = childProcess(tool.file, tool.prefix.concat([
    'developer', 'core-device', 'display', 'serve-web', '--udid', device.serial,
    '--bind', '127.0.0.1', '--http-port', String(port), '--password', password, '--no-audio',
  ]))
  const request = (path, options = {}) => fetch('http://127.0.0.1:' + port + path, {
    redirect: 'error',
    ...options,
    headers: { Authorization: authorization, ...options.headers },
  })
  try {
    const deadline = Date.now() + 12000
    let ready = false
    while (Date.now() < deadline && !processHandle.ended) {
      signal.throwIfAborted()
      try {
        const response = await request('/', { signal: AbortSignal.any([signal, AbortSignal.timeout(500)]) })
        await response.body?.cancel()
        if (response.ok) { ready = true; break }
      } catch {}
      await sleep(180)
    }
    if (!ready) {
      const detail = processHandle.output().replaceAll(password, '[hidden]')
      throw new Error(detail.split(/\r?\n/).slice(-3).join('\n') || 'iPhone 采集服务启动失败。请检查开发者模式和开发者镜像。')
    }
    let keys = new Set()
    return {
      mode: 'coredevice',
      buttons: Object.keys(iphoneButtons),
      ended: processHandle.stopped,
      hasH264Fallback: !!(executable(config.ffmpegPath) || executable('ffmpeg')),
      request,
      async input(input) {
        let path, body
        if (input.kind === 'pointer') {
          path = '/touch'
          body = { type: input.phase === 'up' ? 'release' : 'contact',
            x: Math.round(input.x * 65535), y: Math.round(input.y * 65535) }
        } else if (input.kind === 'hid') {
          path = '/key'
          keys = new Set(input.usages)
          body = { usages: [...keys] }
        } else if (input.kind === 'key' && Object.hasOwn(iphoneButtons, input.key)) {
          path = '/button'
          body = { name: iphoneButtons[input.key] }
        } else {
          throw new Error('iPhone 操作模式支持实体键盘按键。')
        }
        const response = await request(path, { method: 'POST', body: JSON.stringify(body),
          headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(2500) })
        await response.body?.cancel()
        if (!response.ok) throw new Error('iPhone 输入失败，状态 ' + response.status)
      },
      async close() {
        if (keys.size && !processHandle.ended) {
          await request('/key', { method: 'POST', body: '{"usages":[]}', signal: AbortSignal.timeout(600) })
            .then(response => response.body?.cancel(), () => {}).catch(() => {})
        }
        processHandle.stop()
        await Promise.race([processHandle.stopped, sleep(1000)])
      },
    }
  } catch (error) {
    processHandle.stop()
    throw error
  }
}
