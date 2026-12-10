import assert from 'node:assert/strict'
import test from 'node:test'
import { recordCanvas } from '../src/client/capture.js'

test('screen recording keeps a fixed frame through rotation and saves once at the time limit', async t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  let drawnFrame
  let encoderStops = 0
  let trackStops = 0
  const stream = { getTracks: () => [{ stop: () => { trackStops++ } }] }
  const output = {
    getContext: () => ({ fillRect() {}, drawImage: (...args) => { drawnFrame = args } }),
    captureStream(fps) {
      assert.equal(fps, 24)
      return stream
    },
  }
  class Recorder extends EventTarget {
    static isTypeSupported(type) { return type === 'video/mp4' }

    constructor(input, { mimeType }) {
      super()
      assert.equal(input, stream)
      this.mimeType = mimeType
      this.state = 'inactive'
    }

    start() { this.state = 'recording' }

    stop() {
      encoderStops++
      this.state = 'inactive'
      queueMicrotask(() => {
        this.dispatchEvent(Object.assign(new Event('dataavailable'), { data: new Blob(['video']) }))
        this.dispatchEvent(new Event('stop'))
      })
    }
  }
  for (const [name, value] of Object.entries({ document: { createElement: () => output }, MediaRecorder: Recorder })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    t.after(() => old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name])
  }

  const source = { width: 1080, height: 2400 }
  const recording = recordCanvas(source)
  assert.deepEqual([output.width, output.height], [648, 1440])
  Object.assign(source, { width: 2400, height: 1080 })
  t.mock.timers.tick(50)
  assert.deepEqual([output.width, output.height], [648, 1440])
  assert.equal(drawnFrame[1], 0)
  assert.ok(drawnFrame[2] > 0)
  assert.equal(drawnFrame[3], 648)

  t.mock.timers.tick(300000)
  recording.stop()
  const file = await recording.done
  assert.equal(file.type, 'video/mp4')
  assert.equal(await file.text(), 'video')
  assert.deepEqual([encoderStops, trackStops], [1, 1])
})
