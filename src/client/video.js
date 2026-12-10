import { asView, ByteReader, coreDevicePackets } from '../packets.js'

function appendBytes(first, second) {
  const data = new Uint8Array(first.length + second.length)
  data.set(first)
  data.set(second, first.length)
  return data
}

export function avcCodec(config) {
  // Annex B, with either a 3-byte or 4-byte start code.
  for (let i = 0; i + 6 < config.length; i++) {
    if (config[i] !== 0 || config[i + 1] !== 0 || config[i + 2] !== 1) continue
    if ((config[i + 3] & 31) !== 7) continue
    const signature = [...config.subarray(i + 4, i + 7)].map(n => n.toString(16).padStart(2, '0')).join('')
    return 'avc1.' + signature
  }
  throw new Error('scrcpy 返回了未识别的 H.264 配置。')
}

function decoderFor(paint, onError) {
  let decoder
  let needsKey = true
  return {
    async configure(config) {
      if (decoder && decoder.state !== 'closed') decoder.close()
      decoder = undefined
      needsKey = true
      if (!globalThis.VideoDecoder) throw new Error('当前 Harness 运行环境不支持 WebCodecs。')
      const { supported } = await VideoDecoder.isConfigSupported(config)
      if (!supported) return false
      decoder = new VideoDecoder({
        output(frame) { try { paint(frame) } finally { frame.close() } },
        error: onError,
      })
      decoder.configure(config)
      return true
    },
    push(data, key, timestamp) {
      if (!decoder || decoder.state !== 'configured') return
      if (decoder.decodeQueueSize > 24 && !key) {
        needsKey = true
        return
      }
      if (needsKey && !key) return
      needsKey = false
      decoder.decode(new EncodedVideoChunk({ type: key ? 'key' : 'delta', timestamp, data }))
    },
    close() { if (decoder && decoder.state !== 'closed') decoder.close() },
  }
}

async function androidVideo(reader, output, onFormat) {
  const name = new TextDecoder().decode(await reader.read(4))
  if (name !== 'h264') throw new Error('scrcpy 未返回 H.264 视频。')
  let width, height, config
  for (let header; (header = await reader.read(12, true));) {
    const view = asView(header)
    if (header[0] & 0x80) {
      width = view.getUint32(4)
      height = view.getUint32(8)
      config = undefined
      onFormat({ width, height, rotation: 0 })
      continue
    }
    const data = await reader.read(view.getUint32(8))
    if (header[0] & 0x40) {
      config = data
      if (!await output.configure({ codec: avcCodec(data), optimizeForLatency: true })) {
        throw new Error('当前环境无法解码来自 Android 的 H.264 视频。')
      }
      continue
    }
    if (!config) continue
    const key = !!(header[0] & 0x20)
    const timestamp = Number(view.getBigUint64(0) & ((1n << 61n) - 1n))
    output.push(key ? appendBytes(config, data) : data, key, timestamp)
  }
}

function hevcConfig(settings) {
  return {
    codec: settings.codec,
    description: Uint8Array.from(atob(settings.description), char => char.charCodeAt(0)),
    optimizeForLatency: true,
  }
}

function formatFor(settings) {
  return { width: settings.display?.width, height: settings.display?.height,
    rotation: Number(settings.display?.rotation ?? 0) }
}

async function iphoneVideo(reader, output, onFormat, initialConfig) {
  let timestamp = 0
  let config = initialConfig
  for await (const { type, data } of coreDevicePackets(reader)) {
    if (type === 3) {
      const settings = JSON.parse(new TextDecoder().decode(data))
      config = hevcConfig(settings)
      if (!await output.configure(config)) throw new Error('当前环境不支持这个 HEVC 编码。')
      onFormat(formatFor(settings))
    } else if (type === 4) {
      onFormat({ rotation: JSON.parse(new TextDecoder().decode(data)).rotation })
    } else if (type === 5) {
      if (JSON.parse(new TextDecoder().decode(data)).disconnected) throw new Error('iPhone 已断开。')
    } else if (type === 0 || type === 1 || type === 2) {
      if (type === 2 && !await output.configure(config)) throw new Error('当前环境不支持这个 HEVC 编码。')
      output.push(data, type !== 1, timestamp)
      timestamp += 16_667
    }
  }
}

async function codecSettings(request, path, signal) {
  for (let i = 0; i < 5; i++) {
    const response = await request(path + '/codec', { signal })
    if (response.ok) return response.json()
    await response.body?.cancel()
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  throw new Error('iPhone 未返回视频编码配置，请检查开发者镜像后重连。')
}

const AVC_MP4 = 'video/mp4; codecs="avc1.42C02A"'

async function mp4Video(request, path, signal, paint, fault) {
  if (!globalThis.MediaSource?.isTypeSupported(AVC_MP4)) throw new Error('当前环境无法播放转换后的 H.264。')
  const response = await request(path + '/mp4', { signal })
  if (!response.ok) throw new Error((await response.json()).error)
  const media = new MediaSource()
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  const url = URL.createObjectURL(media)
  let frameRequest
  function draw() {
    if (signal.aborted) return
    paint(video)
    frameRequest = video.requestVideoFrameCallback(draw)
  }
  const abort = () => video.pause()
  signal.addEventListener('abort', abort, { once: true })
  try {
    const ready = new Promise((resolve, reject) => {
      media.addEventListener('sourceopen', resolve, { once: true, signal })
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    })
    video.src = url
    await ready
    const buffer = media.addSourceBuffer(AVC_MP4)
    video.play().catch(error => { if (!signal.aborted) fault(error) })
    frameRequest = video.requestVideoFrameCallback(draw)
    function update(change) {
      return new Promise((resolve, reject) => {
        signal.throwIfAborted()
        const abortUpdate = () => reject(signal.reason)
        signal.addEventListener('abort', abortUpdate, { once: true })
        buffer.addEventListener('updateend', () => {
          signal.removeEventListener('abort', abortUpdate)
          resolve()
        }, { once: true, signal })
        change()
      })
    }
    for await (const bytes of response.body) {
      if (buffer.buffered.length && video.currentTime - buffer.buffered.start(0) > 12) {
        await update(() => buffer.remove(buffer.buffered.start(0), video.currentTime - 5))
      }
      await update(() => buffer.appendBuffer(bytes))
      const end = buffer.buffered.length ? buffer.buffered.end(buffer.buffered.length - 1) : 0
      if (end - video.currentTime > 0.8) video.currentTime = end - 0.18
    }
  } finally {
    signal.removeEventListener('abort', abort)
    if (frameRequest !== undefined) video.cancelVideoFrameCallback(frameRequest)
    video.pause()
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
    await response.body?.cancel().catch(() => {})
  }
}

export async function monitorVideo(info, request, signal, paint, onFormat, onError) {
  const path = '/sessions/' + info.id
  const decoder = decoderFor(paint, onError)
  let initialConfig
  try {
    if (info.mode === 'coredevice') {
      const settings = await codecSettings(request, path, signal)
      onFormat(formatFor(settings))
      initialConfig = hevcConfig(settings)
      if (!globalThis.VideoDecoder || !await decoder.configure(initialConfig)) {
        if (!info.h264Fallback) throw new Error('当前电脑无法解码 HEVC。安装 FFmpeg 可使用 H.264，或改用截图。')
        return await mp4Video(request, path, signal, paint, onError)
      }
    }
    const response = await request(path + '/video', { signal })
    if (!response.ok) throw new Error((await response.json()).error)
    const reader = new ByteReader(response.body)
    try {
      if (info.mode === 'scrcpy') await androidVideo(reader, decoder, onFormat)
      else await iphoneVideo(reader, decoder, onFormat, initialConfig)
    } finally {
      await reader.close()
    }
  } finally {
    decoder.close()
  }
}
