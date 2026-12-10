import { randomUUID } from 'node:crypto'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { androidDevices, startAndroid } from './android.js'
import { deviceFiles, FILE_LIMIT, filePath } from './device-files.js'
import { iphoneDevices, iphoneScreenshot, startIphone } from './ios.js'
import { adbPath, executable, iosTool } from './process.js'
import { createSetup } from './setup.js'
import { simulatorDevices, startSimulator } from './simulator.js'
import { transcodeIphone } from './transcode.js'
import { startWda, wdaTargets } from './wda.js'

export const name = 'mobile-dev-preview'
export const inject = ['webServer']
const PREFIX = '/api/mobile-dev-preview'
const LOCAL_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const SESSION_TIMEOUT = 25000

function json(response, status, value) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  response.end(JSON.stringify(value))
}

async function body(request) {
  if (!request.headers['content-type']?.startsWith('application/json')) throw new Error('需要 JSON 请求。')
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > 8192) throw new Error('输入数据过长。')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export function validateInput(value) {
  if (value?.kind === 'pointer') {
    if (!['down', 'move', 'up'].includes(value.phase) ||
        ![value.x, value.y].every(n => typeof n === 'number' && n >= 0 && n <= 1) ||
        ![value.width, value.height].every(n => Number.isInteger(n) && n > 0 && n <= 65535)) {
      throw new Error('触控坐标无效。')
    }
    return { kind: 'pointer', phase: value.phase, x: value.x, y: value.y,
      width: value.width, height: value.height }
  }
  if (value?.kind === 'key' && typeof value.key === 'string' && value.key.length <= 24) {
    return { kind: 'key', key: value.key }
  }
  if (value?.kind === 'hid' && Array.isArray(value.usages) && value.usages.length <= 12 &&
      value.usages.every(n => Number.isInteger(n) && n > 0 && n <= 255)) {
    return { kind: 'hid', usages: [...new Set(value.usages)] }
  }
  if (value?.kind === 'text' && typeof value.text === 'string' && Buffer.byteLength(value.text) <= 4096) {
    return { kind: 'text', text: value.text }
  }
  throw new Error('无法识别该设备输入。')
}

const getConfig = (config) => ({
  adbPath: config.adbPath || process.env.DSH_MOBILE_ADB,
  scrcpyServerPath: config.scrcpyServerPath || process.env.DSH_MOBILE_SCRCPY_SERVER,
  pymobiledevice3Path: config.pymobiledevice3Path || process.env.DSH_MOBILE_PMD3,
  pythonPath: config.pythonPath || process.env.DSH_MOBILE_PYTHON,
  goIosPath: config.goIosPath || process.env.DSH_MOBILE_GO_IOS,
  ffmpegPath: config.ffmpegPath || process.env.DSH_MOBILE_FFMPEG,
  toolsDir: config.toolsDir,
  wdaTargets: wdaTargets(config.wdaTargets || process.env.DSH_MOBILE_WDA_TARGETS),
})

export function createMobileHost(config = {}) {
  config = getConfig(config)
  const sessions = new Map()
  const reserved = new Map()
  const setup = createSetup(config)
  let closing = false

  async function listDevices() {
    const results = await Promise.allSettled([androidDevices(config), iphoneDevices(config), simulatorDevices()])
    const devices = results.flatMap(result => result.status === 'fulfilled' ? result.value : [])
    for (const serial of Object.keys(config.wdaTargets)) {
      if (!devices.some(device => device.id === 'ios:' + serial)) {
        devices.push({ id: 'ios:' + serial, serial, name: 'iPhone · WDA', platform: 'ios', state: 'device' })
      }
    }
    return {
      devices,
      errors: results.flatMap((result, index) => result.status === 'rejected'
        ? [(index === 0 ? 'Android' : 'iPhone') + ' · ' + (result.reason.message || result.reason).toString().slice(0, 250)] : []),
      tools: { adb: !!adbPath(config), iphone: !!iosTool(config), goIos: !!(executable(config.goIosPath) || executable('ios')) },
    }
  }

  async function end(session) {
    if (session.ending) return session.ending
    sessions.delete(session.id)
    session.ending = (async () => {
      await session.inputs.catch(() => {})
      if (session.touch) {
        await session.connection.input({ ...session.touch, phase: 'up' }).catch(() => {})
      }
      session.abort.abort()
      await session.connection.close()
    })().finally(() => reserved.delete(session.device.id))
    return session.ending
  }

  async function start(peerId, deviceId, snapshot, replace, response) {
    if (typeof deviceId !== 'string') throw new Error('需要指定设备。')
    const { devices, errors } = await listDevices()
    const device = devices.find(entry => entry.id === deviceId)
    if (!device) throw new Error(errors[0] || '设备已断开，请重新选择。')
    if (device.state !== 'device') throw new Error('设备未就绪，请解锁并检查 USB 调试授权。')
    while (true) {
      if (closing || response.destroyed) throw new Error('预览请求已取消。')
      const previous = reserved.get(device.id)
      if (!previous) break
      if (previous.session?.ending) {
        await previous.session.ending
      } else if (!replace) {
        return null
      } else if (previous.session) {
        await end(previous.session)
      } else {
        previous.abort.abort()
        await previous.opened
      }
    }
    const abort = new AbortController()
    const { promise: opened, resolve: finishOpening } = Promise.withResolvers()
    const reservation = { abort, opened, session: null }
    const cancel = () => { if (!response.writableEnded) abort.abort() }
    response.once('close', cancel)
    reserved.set(device.id, reservation)
    try {
      const forceSnapshot = snapshot && device.platform === 'ios'
      const connection = device.simulator ? startSimulator(device) : forceSnapshot ? {
        mode: 'snapshot', screenshot: signal => iphoneScreenshot(device, config, signal), close() {},
      } : device.platform === 'ios' && config.wdaTargets[device.serial]
        ? await startWda(config.wdaTargets[device.serial], abort.signal)
        : await (device.platform === 'android' ? startAndroid : startIphone)(device, config, abort.signal)
      if (abort.signal.aborted || response.destroyed) {
        await connection.close()
        throw new Error('预览请求已取消。')
      }
      const session = {
        id: randomUUID(), peerId, device, connection, abort, touched: Date.now(),
        files: deviceFiles(device, config),
        inputs: Promise.resolve(), pendingInputs: 0, activeStream: false,
      }
      reservation.session = session
      sessions.set(session.id, session)
      connection.ended?.then(() => end(session)).catch(() => {})
      return session
    } catch (error) {
      reserved.delete(device.id)
      throw error
    } finally {
      response.off('close', cancel)
      finishOpening()
    }
  }

  async function video(response, session, mp4) {
    const { connection } = session
    if (session.activeStream) return json(response, 409, { error: '该预览已连接视频流。' })
    if (!connection.video && !connection.request) return json(response, 409, { error: '设备仅支持截图。' })
    const streamAbort = new AbortController()
    const onClose = () => streamAbort.abort()
    const signal = AbortSignal.any([session.abort.signal, streamAbort.signal])
    response.once('close', onClose)
    session.activeStream = true
    // Harness gzip can buffer small video packets for seconds on mostly static screens.
    response.setHeader('cache-control', 'no-store, no-transform')
    response.setHeader('content-type', mp4 ? 'video/mp4' : 'application/octet-stream')
    try {
      if (connection.video) {
        await pipeline(connection.video, response, { signal })
      } else if (mp4) {
        await transcodeIphone(connection, config, response, signal)
      } else {
        const upstream = await connection.request('/stream.bin', { signal })
        if (!upstream.ok || !upstream.body) {
          await upstream.body?.cancel()
          throw new Error('iPhone 未返回视频。请检查 USB 连接和开发者镜像。')
        }
        await pipeline(Readable.fromWeb(upstream.body), response, { signal })
      }
    } finally {
      response.off('close', onClose)
      session.activeStream = false
      if (connection.video) await end(session)
    }
  }

  async function handler(request, response, peer) {
    if (!peer || peer.principal?.kind !== 'owner' || !LOCAL_ADDRESSES.has(request.socket.remoteAddress) ||
        request.headers['x-dsh-mobile-preview'] !== '1') {
      return json(response, 403, { error: '设备预览仅接受经过认证的本机 Harness 请求。' })
    }
    try {
      const parts = new URL(request.url || '/', 'http://127.0.0.1').pathname.slice(PREFIX.length).split('/').slice(1)
      const [resource, id, action] = parts
      const method = request.method
      if (resource === 'devices' && parts.length === 1 && method === 'GET') {
        return json(response, 200, await listDevices())
      }
      if (resource === 'setup' && parts.length === 1) {
        if (method === 'GET') return json(response, 200, await setup.report())
        if (method === 'POST') {
          const options = await body(request)
          return json(response, 200, await setup.install(options?.platform))
        }
      }
      if (resource === 'sessions' && parts.length === 1 && method === 'POST') {
        const options = await body(request)
        const session = await start(peer.id, options.deviceId, options.snapshot === true, options.replace === true, response)
        if (!session) return json(response, 409, { error: '手机正在另一个窗口预览。点击「连接手机」可切换到这里。' })
        return json(response, 201, { id: session.id, mode: session.connection.mode,
          h264Fallback: session.connection.hasH264Fallback === true, layout: !!session.connection.layout,
          camera: !!session.connection.openCamera,
          buttons: session.connection.buttons || [],
          files: session.files ? { root: session.files.root, maxBytes: FILE_LIMIT } : undefined })
      }
      const session = resource === 'sessions' && sessions.get(id)
      if (!session || session.peerId !== peer.id || parts.length > 3) {
        return json(response, 404, { error: '预览会话已关闭。' })
      }
      session.touched = Date.now()
      if (action === 'heartbeat' && method === 'POST') {
        response.writeHead(204, { 'cache-control': 'no-store' })
        return response.end()
      }
      if (!action && method === 'DELETE') {
        await end(session)
        return json(response, 200, {})
      }
      const { connection } = session
      if (method === 'GET' && (action === 'video' || action === 'mp4')) {
        return await video(response, session, action === 'mp4')
      }
      if (action === 'codec' && method === 'GET' && connection.request) {
        const upstream = await connection.request('/codec', {
          signal: AbortSignal.any([session.abort.signal, AbortSignal.timeout(8000)]),
        })
        const content = upstream.ok ? await upstream.json() : { error: 'iPhone 视频正在启动，请稍候。' }
        if (!upstream.ok) await upstream.body?.cancel()
        return json(response, upstream.status, content)
      }
      if (action === 'snapshot' && method === 'GET' && connection.screenshot) {
        const picture = await connection.screenshot(session.abort.signal)
        response.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' })
        return response.end(picture)
      }
      if (action === 'camera' && method === 'POST' && connection.openCamera) {
        if (session.openingCamera) return json(response, 409, { error: '相机正在打开。' })
        session.openingCamera = true
        try {
          await connection.openCamera(session.abort.signal)
          if (!response.destroyed) return json(response, 200, {})
        } finally {
          session.openingCamera = false
        }
        return
      }
      if (action === 'layout' && method === 'GET' && connection.layout) {
        if (session.layoutPending) return json(response, 409, { error: '正在读取设备布局。' })
        const canceled = new AbortController()
        const cancel = () => canceled.abort()
        response.once('close', cancel)
        session.layoutPending = true
        try {
          const signal = AbortSignal.any([session.abort.signal, canceled.signal])
          const capture = await connection.layout(signal)
          if (response.destroyed) return
          if (signal.aborted) return json(response, 409, { error: '布局读取已取消。' })
          return json(response, 200, capture)
        } finally {
          session.layoutPending = false
          response.off('close', cancel)
        }
      }
      if ((action === 'files' || action === 'download') && method === 'POST' && session.files) {
        const download = action === 'download'
        const path = filePath((await body(request))?.path, download)
        if (session.pendingFiles) return json(response, 409, { error: '正在处理另一个文件请求。' })
        const canceled = new AbortController()
        const cancel = () => canceled.abort()
        response.once('close', cancel)
        session.pendingFiles = true
        try {
          const signal = AbortSignal.any([session.abort.signal, canceled.signal])
          if (!download) {
            const listing = await session.files.list(path, signal)
            if (!signal.aborted && !response.destroyed) return json(response, 200, listing)
            return
          }
          const contents = await session.files.download(path, signal)
          if (signal.aborted || response.destroyed) return
          response.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store',
            'content-length': contents.length, 'content-disposition': 'attachment', 'x-content-type-options': 'nosniff' })
          return response.end(contents)
        } finally {
          session.pendingFiles = false
          response.off('close', cancel)
        }
      }
      if (action === 'input' && method === 'POST' && connection.input) {
        const value = validateInput(await body(request))
        if (session.pendingInputs >= 24) return json(response, 429, { error: '设备输入繁忙。' })
        session.pendingInputs++
        const result = session.inputs.catch(() => {}).then(async () => {
          if (session.ending) return
          session.abort.signal.throwIfAborted()
          if (value.kind === 'pointer' && value.phase !== 'down' && !session.touch) return
          if (value.kind === 'pointer' && value.phase === 'down' && session.touch) {
            await connection.input({ ...session.touch, phase: 'up' })
            session.touch = undefined
          }
          await connection.input(value)
          if (value.kind === 'pointer') session.touch = value.phase === 'up' ? undefined : value
        }).finally(() => { session.pendingInputs-- })
        session.inputs = result
        await result
        return json(response, 200, {})
      }
      return json(response, 404, { error: '该设备不支持此操作。' })
    } catch (error) {
      if (response.destroyed) return
      if (!response.headersSent) return json(response, 422, { error: String(error.message || error).slice(0, 650) })
      response.destroy()
    }
  }

  const timer = setInterval(() => {
    for (const session of sessions.values()) {
      if (Date.now() - session.touched >= SESSION_TIMEOUT) void end(session).catch(() => {})
    }
  }, 5000)
  timer.unref()

  return {
    handler,
    async close() {
      closing = true
      clearInterval(timer)
      const releases = [...reserved.values()].map(({ abort, opened, session }) => {
        if (session) return end(session)
        abort.abort()
        return opened
      })
      await Promise.allSettled([setup.close(), ...releases])
    },
  }
}

export function apply(ctx, config = {}) {
  ctx.effect(() => {
    const server = createMobileHost(config)
    const dispose = ctx.webServer.register({ kind: 'prefix', path: PREFIX, auth: 'required', handler: server.handler })
    return async () => {
      dispose()
      await server.close()
    }
  })
}
