import { defaultT } from './locales.js'

const RECORD_FPS = 24
const RECORD_LIMIT_MS = 5 * 60 * 1000
const RECORD_LIMIT_BYTES = 96 * 1024 * 1024
const BITRATE = 2400000

export const canvasBlob = (canvas, t = defaultT) => new Promise((resolve, reject) =>
  canvas.toBlob(value => value ? resolve(value) : reject(new Error(t('error.exportFailed'))), 'image/png'))

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: url, download: filename }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function captureFilename(kind, extension) {
  return 'mobile-' + kind + '-' + new Date().toISOString().replaceAll(':', '-').slice(0, 19) + 'Z.' + extension
}

export function canRecordCanvas(canvas) {
  return typeof canvas?.captureStream === 'function' && typeof globalThis.MediaRecorder === 'function'
}

function newRecorder(stream) {
  const options = { videoBitsPerSecond: BITRATE }
  for (const mimeType of ['video/mp4', 'video/webm;codecs=vp8', 'video/webm']) {
    if (!MediaRecorder.isTypeSupported(mimeType)) continue
    try { return new MediaRecorder(stream, { ...options, mimeType }) } catch {}
  }
  return new MediaRecorder(stream, options)
}

export function recordCanvas(source, t = defaultT) {
  const size = Math.max(source.width, source.height)
  const scale = Math.min(1, 1440 / size)
  const canvas = document.createElement('canvas')
  // Keep the encoder's dimensions fixed and letterbox if the device rotates.
  canvas.width = Math.max(2, Math.floor(source.width * scale / 2) * 2)
  canvas.height = Math.max(2, Math.floor(source.height * scale / 2) * 2)
  const gc = canvas.getContext('2d', { alpha: false })
  function draw() {
    if (!source.width || !source.height) return
    const fit = Math.min(canvas.width / source.width, canvas.height / source.height)
    const width = source.width * fit
    const height = source.height * fit
    gc.fillRect(0, 0, canvas.width, canvas.height)
    gc.drawImage(source, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
  }
  draw()
  const stream = canvas.captureStream(RECORD_FPS)
  const releaseTracks = () => { for (const track of stream.getTracks()) track.stop() }
  let recorder, frameTimer, deadline
  let bytes = 0
  const chunks = []
  function stopDrawing() {
    clearInterval(frameTimer)
    clearTimeout(deadline)
  }
  function stop() {
    stopDrawing()
    if (recorder.state !== 'inactive') recorder.stop()
  }
  try {
    recorder = newRecorder(stream)
    const done = new Promise((resolve, reject) => {
      recorder.addEventListener('dataavailable', ({ data }) => {
        if (!data.size) return
        chunks.push(data)
        bytes += data.size
        if (bytes >= RECORD_LIMIT_BYTES) stop()
      })
      recorder.addEventListener('error', () => {
        stopDrawing()
        releaseTracks()
        reject(new Error(t('error.recordEncodeFailed')))
      }, { once: true })
      recorder.addEventListener('stop', () => {
        stopDrawing()
        releaseTracks()
        const type = recorder.mimeType || chunks[0]?.type || 'video/webm'
        if (bytes) resolve(new Blob(chunks, { type }))
        else reject(new Error(t('error.recordEmpty')))
      }, { once: true })
    })
    recorder.start(500)
    draw()
    frameTimer = setInterval(draw, 1000 / RECORD_FPS)
    deadline = setTimeout(stop, RECORD_LIMIT_MS)
    return { done, stop }
  } catch (error) {
    stopDrawing()
    releaseTracks()
    throw error
  }
}
