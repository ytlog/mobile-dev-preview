// Exact byte reads across arbitrary HTTP or socket chunk boundaries.
export class ByteReader {
  constructor(iterable) {
    this.source = iterable[Symbol.asyncIterator]()
    this.pending = new Uint8Array()
  }

  async read(size, allowEnd = false) {
    if (!Number.isInteger(size) || size < 0 || size > 16 * 1024 * 1024) {
      throw new Error('视频数据长度无效。')
    }
    if (this.pending.length >= size) {
      const result = this.pending.subarray(0, size)
      this.pending = this.pending.subarray(size)
      return result
    }
    const target = new Uint8Array(size)
    let count = 0
    while (count < size) {
      if (this.pending.length === 0) {
        const chunk = await this.source.next()
        if (chunk.done) {
          if (allowEnd && count === 0) return null
          throw new Error('视频流提前关闭。')
        }
        this.pending = chunk.value
        continue
      }
      const length = Math.min(size - count, this.pending.length)
      target.set(this.pending.subarray(0, length), count)
      this.pending = this.pending.subarray(length)
      count += length
    }
    return target
  }

  async close() {
    await this.source.return?.()
  }
}

export const asView = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

export async function* coreDevicePackets(reader) {
  for (let header; (header = await reader.read(4, true));) {
    const size = asView(header).getUint32(0)
    // The length includes the 1-byte packet type.
    if (size < 1) throw new Error('iPhone 视频包长度无效。')
    const packet = await reader.read(size)
    yield { type: packet[0], data: packet.subarray(1) }
  }
}

// Convert length-prefixed HEVC samples and its hvcC parameter arrays to Annex B for ffmpeg.
export function hevcConfigurationAnnexB(bytes) {
  const view = asView(bytes)
  if (bytes.length < 23) throw new Error('iPhone HEVC 配置不完整。')
  const sets = []
  let offset = 23
  for (let index = 0; index < bytes[22]; index++) {
    const count = view.getUint16(offset + 1)
    offset += 3
    for (let i = 0; i < count; i++) {
      const length = view.getUint16(offset)
      offset += 2
      if (offset + length > bytes.length) throw new Error('iPhone HEVC 参数集损坏。')
      sets.push(new Uint8Array([0, 0, 0, 1]), bytes.subarray(offset, offset + length))
      offset += length
    }
  }
  return { sets, lengthBytes: (bytes[21] & 3) + 1 }
}

export function* hevcSampleAnnexB(bytes, lengthBytes) {
  for (let offset = 0; offset + lengthBytes <= bytes.length;) {
    let length = 0
    for (let i = 0; i < lengthBytes; i++) length = length * 256 + bytes[offset++]
    if (length <= 0 || offset + length > bytes.length) throw new Error('iPhone HEVC 视频包损坏。')
    yield new Uint8Array([0, 0, 0, 1])
    yield bytes.subarray(offset, offset + length)
    offset += length
  }
}
