import { createHash, randomBytes } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createConnection } from 'node:net'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { androidButtons } from './device-commands.js'
import { adbPath, childProcess, command, executable, sleep } from './process.js'
import { managedPaths, SCRCPY_SHA256, SCRCPY_VERSION } from './tool-paths.js'

export { SCRCPY_VERSION } from './tool-paths.js'
const ANDROID_KEYS = Object.freeze({
  ...androidButtons, Backspace: 67, Delete: 112, Enter: 66, Tab: 61, Escape: 4,
  ArrowUp: 19, ArrowDown: 20, ArrowLeft: 21, ArrowRight: 22,
})

export async function androidDevices(config) {
  const adb = adbPath(config)
  if (!adb) return []
  const { stdout } = await command(adb, ['devices', '-l'])
  return stdout.split(/\r?\n/).slice(1).flatMap(line => {
    const [serial, state, ...properties] = line.trim().split(/\s+/)
    if (!serial || !state) return []
    const model = properties.find(property => property.startsWith('model:'))?.slice(6).replaceAll('_', ' ')
    return [{ id: 'android:' + serial, serial, name: model || 'Android ' + serial, platform: 'android', state }]
  })
}

export function scrcpyServer(config) {
  const explicit = config.scrcpyServerPath || process.env.SCRCPY_SERVER_PATH
  try { if (explicit && statSync(explicit, { throwIfNoEntry: false })?.isFile()) return explicit } catch {}
  const managed = managedPaths(config).scrcpy
  const executablePath = executable('scrcpy')
  const directories = [
    ...(executablePath ? [dirname(executablePath), join(dirname(executablePath), '..', 'share', 'scrcpy')] : []),
    '/opt/homebrew/share/scrcpy', '/usr/local/share/scrcpy', '/usr/share/scrcpy',
  ]
  if (process.platform === 'darwin') {
    for (const root of [join(homedir(), 'Applications'), '/Applications']) {
      if (!existsSync(root)) continue
      try {
        for (const name of readdirSync(root)) {
          if (name.startsWith('scrcpy-') && name.endsWith('v' + SCRCPY_VERSION)) directories.push(join(root, name))
        }
      } catch {}
    }
  }
  const candidates = [managed]
  for (const directory of directories) {
    for (const name of ['scrcpy-server', 'scrcpy-server.jar', 'scrcpy-server-v' + SCRCPY_VERSION]) {
      candidates.push(join(directory, name))
    }
  }
  return candidates.find(path => {
    try {
      const stat = statSync(path, { throwIfNoEntry: false })
      return stat?.isFile() && stat.size < 4 * 1024 * 1024 &&
        createHash('sha256').update(readFileSync(path)).digest('hex') === SCRCPY_SHA256
    } catch { return false }
  })
}

function connect(port, waitForDummy) {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host: '127.0.0.1', port })
    const timer = setTimeout(() => fail(new Error('scrcpy 连接超时。')), 750)
    const cleanup = () => {
      clearTimeout(timer)
      socket.off('error', fail)
      socket.off('end', end)
    }
    const fail = error => {
      cleanup()
      socket.destroy()
      reject(error)
    }
    const end = () => fail(new Error('scrcpy 尚未接受连接。'))
    socket.on('error', fail)
    socket.once('end', end)
    const open = chunk => {
      socket.pause()
      if (chunk?.length > 1) socket.unshift(chunk.subarray(1))
      cleanup()
      // Normal listeners are installed by the session before the socket is resumed.
      socket.on('error', () => {})
      resolve(socket)
    }
    if (waitForDummy) socket.once('data', open)
    else socket.once('connect', () => open())
  })
}

export function androidInputPacket(input) {
  if (input.kind === 'pointer') {
    const packet = Buffer.alloc(32)
    packet[0] = 2
    packet[1] = { down: 0, up: 1, move: 2 }[input.phase]
    packet.writeBigUInt64BE(0xffff_ffff_ffff_fffen, 2)
    packet.writeUInt32BE(Math.min(input.width - 1, Math.floor(input.x * input.width)), 10)
    packet.writeUInt32BE(Math.min(input.height - 1, Math.floor(input.y * input.height)), 14)
    packet.writeUInt16BE(input.width, 18)
    packet.writeUInt16BE(input.height, 20)
    packet.writeUInt16BE(input.phase === 'up' ? 0 : 0xffff, 22)
    return packet
  }
  if (input.kind === 'key' && Object.hasOwn(ANDROID_KEYS, input.key)) {
    const packet = Buffer.alloc(28)
    packet.writeUInt32BE(ANDROID_KEYS[input.key], 2)
    packet[15] = 1
    packet.writeUInt32BE(ANDROID_KEYS[input.key], 16)
    return packet
  }
  if (input.kind === 'text') {
    const bytes = Buffer.from(input.text)
    const packet = Buffer.alloc(14 + bytes.length)
    packet[0] = 9
    packet[9] = 1
    packet.writeUInt32BE(bytes.length, 10)
    bytes.copy(packet, 14)
    return packet
  }
  throw new Error('该按键不受支持。')
}

async function captureLayout(run, signal) {
  let output
  try {
    const { stdout } = await run(['exec-out', 'uiautomator', 'dump', '/dev/tty'], {
      signal, timeout: 12000, maxBuffer: 8 * 1024 * 1024,
    })
    output = stdout
  } catch {
    signal.throwIfAborted()
    throw new Error('读取 Android 布局超时或失败。')
  }
  const start = output.indexOf('<hierarchy')
  const end = output.lastIndexOf('</hierarchy>')
  if (start < 0 || end < start) throw new Error('当前页面未提供可读取的系统布局。')
  const xml = output.slice(start, end + '</hierarchy>'.length)

  // Layout bounds are screen pixels. The root view can omit system bars.
  const { stdout: picture } = await run(['exec-out', 'screencap', '-p'], {
    signal, encoding: 'buffer', maxBuffer: 32 * 1024 * 1024,
  }).catch(() => {
    signal.throwIfAborted()
    throw new Error('无法取得用于核对布局的 Android 画面。')
  })
  if (picture.length < 24 || picture.readBigUInt64BE(0) !== 0x89504e470d0a1a0an) {
    throw new Error('Android 未返回可用于核对布局的 PNG。')
  }
  return { xml, picture: picture.toString('base64') }
}

export async function startAndroid(device, config, signal) {
  const adb = adbPath(config)
  if (!adb) throw new Error('找不到 Android SDK 的 adb。')
  const server = scrcpyServer(config)
  if (!server) throw new Error('找不到 scrcpy 5.0.1 服务端。请打开「环境配置」安装或查看手动配置。')
  const scid = (randomBytes(4).readUInt32BE() & 0x7fff_ffff).toString(16).padStart(8, '0')
  const remote = '/data/local/tmp/dsh-mobile-' + scid + '.jar'
  const args = ['-s', device.serial]
  const run = (commandArgs, options) => command(adb, args.concat(commandArgs), options)
  let port
  let processHandle
  let video
  let control
  let closed
  async function close() {
    if (closed) return closed
    closed = (async () => {
      video?.destroy()
      control?.destroy()
      processHandle?.stop()
      if (port) await run(['forward', '--remove', 'tcp:' + port]).catch(() => {})
      await run(['shell', 'rm', '-f', remote]).catch(() => {})
    })()
    return closed
  }
  try {
    signal.throwIfAborted()
    await run(['push', server, remote], { timeout: 10000, signal })
    const forwarded = await run(['forward', 'tcp:0', 'localabstract:scrcpy_' + scid])
    port = Number(forwarded.stdout.trim())
    if (!Number.isInteger(port) || port < 1) throw new Error('ADB 未返回本地转发端口。')
    signal.throwIfAborted()
    processHandle = childProcess(adb, args.concat([
      'shell', 'CLASSPATH=' + remote, 'app_process', '/', 'com.genymobile.scrcpy.Server', SCRCPY_VERSION,
      'scid=' + scid, 'tunnel_forward=true', 'audio=false', 'control=true', 'video_codec=h264',
      'max_size=1440', 'max_fps=45', 'send_device_meta=false', 'clipboard_autosync=false',
      'power_on=false', 'cleanup=false', 'log_level=warn',
    ]))
    const deadline = Date.now() + 6500
    while (!video && Date.now() < deadline && !processHandle.ended) {
      signal.throwIfAborted()
      try { video = await connect(port, true) } catch { await sleep(125) }
    }
    if (!video) throw new Error(processHandle.output() || 'scrcpy 服务端连接失败。')
    control = await connect(port, false)
    control.resume() // Drain clipboard acknowledgements from the device.
    signal.throwIfAborted()
    return {
      mode: 'scrcpy',
      buttons: Object.keys(androidButtons),
      video,
      ended: processHandle.stopped,
      layout: requestSignal => captureLayout(run, requestSignal),
      async openCamera(requestSignal) {
        try {
          const { stdout, stderr } = await run(['shell', 'am', 'start', '-a', 'android.media.action.STILL_IMAGE_CAMERA'],
            { signal: requestSignal, timeout: 5000 })
          if (/(?:^|\n)Error:/u.test(stdout + '\n' + stderr)) throw new Error('camera launch failed')
        } catch {
          requestSignal.throwIfAborted()
          throw new Error('无法打开 Android 相机。请解锁设备并检查设备上的相机应用。')
        }
      },
      input(input) {
        if (control.destroyed) throw new Error('设备触控连接已关闭。')
        return new Promise((resolve, reject) => {
          control.write(androidInputPacket(input), error => error ? reject(error) : resolve())
        })
      },
      close,
    }
  } catch (error) {
    await close()
    throw error
  }
}
