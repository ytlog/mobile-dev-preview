import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { childProcess, executable } from './process.js'
import { ByteReader, coreDevicePackets, hevcConfigurationAnnexB, hevcSampleAnnexB } from './packets.js'

async function* annexB(stream, initialDescription) {
  const reader = new ByteReader(stream)
  let { sets, lengthBytes } = hevcConfigurationAnnexB(Buffer.from(initialDescription, 'base64'))
  try {
    for await (const { type, data } of coreDevicePackets(reader)) {
      if (type === 3) {
        const settings = JSON.parse(Buffer.from(data).toString())
        if (settings.description) {
          ({ sets, lengthBytes } = hevcConfigurationAnnexB(Buffer.from(settings.description, 'base64')))
        }
      }
      if (type === 0 || type === 2) yield* sets
      if (type <= 2) yield* hevcSampleAnnexB(data, lengthBytes)
    }
  } finally {
    await reader.close()
  }
}

export async function transcodeIphone(connection, config, response, signal) {
  const ffmpeg = executable(config.ffmpegPath) || executable('ffmpeg')
  if (!ffmpeg) throw new Error('当前环境无法解码 HEVC。安装 FFmpeg 后可转成 H.264。')
  const codec = await connection.request('/codec', { signal })
  if (!codec.ok) {
    await codec.body?.cancel()
    throw new Error('iPhone 视频编码参数暂不可用，请重试。')
  }
  const settings = await codec.json()
  if (!settings.description) throw new Error('iPhone 未返回 HEVC 编码配置。')
  const source = await connection.request('/stream.bin', { signal })
  if (!source.ok || !source.body) {
    await source.body?.cancel()
    throw new Error('iPhone 视频流暂不可用。')
  }
  const processHandle = childProcess(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-f', 'hevc', '-r', '30', '-i', 'pipe:0',
    '-an', '-vf', 'scale=1280:1280:force_original_aspect_ratio=decrease:force_divisible_by=2',
    '-c:v', 'libx264', '-profile:v', 'baseline', '-level', '4.2', '-pix_fmt', 'yuv420p',
    '-preset', 'ultrafast', '-tune', 'zerolatency', '-g', '15',
    '-movflags', 'empty_moov+default_base_moof+frag_keyframe', '-frag_duration', '100000',
    '-flush_packets', '1', '-f', 'mp4', 'pipe:1',
  ], ['pipe', 'pipe', 'pipe'])
  try {
    const input = pipeline(Readable.from(annexB(source.body, settings.description)), processHandle.child.stdin, { signal })
    const output = pipeline(processHandle.child.stdout, response, { signal })
    await Promise.all([input, output])
  } finally {
    processHandle.stop()
  }
}
