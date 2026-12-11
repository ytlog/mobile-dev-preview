import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { androidInputPacket } from '../src/android.js'
import { avcCodec } from '../src/client/video.js'
import { createDraftAnnotations } from '../src/client/draft-annotations.js'
import { drawAnnotationOverlay, drawLayoutGrid, notePosition, pointOnFrame, unrotate } from '../src/client/geometry.js'
import { hidUsage, inputQueue } from '../src/client/input.js'
import { hitLayout, parentElement, similarPixels } from '../src/client/layout.js'
import { createTranslator, displayDeviceName, displayFileRoot, en, localizeMessage, zh } from '../src/client/locales.js'
import { androidButtons, iphoneButtons, shortcutKey } from '../src/device-commands.js'
import { filePath } from '../src/device-files.js'
import { createMobileHost, validateInput } from '../src/host.js'
import { ByteReader, coreDevicePackets, hevcConfigurationAnnexB, hevcSampleAnnexB } from '../src/packets.js'
import { startWda, wdaTargets } from '../src/wda.js'
import { bootedIosSimulators } from '../src/simulator.js'

test('video packets survive fragmented lengths and payloads', async () => {
  const stream = (async function* () {
    yield Buffer.from([0, 0])
    yield Buffer.from([0, 3, 2, 9])
    yield Buffer.from([8, 0, 0, 0, 2, 4, 0])
  })()
  const packets = []
  for await (const packet of coreDevicePackets(new ByteReader(stream))) {
    packets.push([packet.type, ...packet.data])
  }
  assert.deepEqual(packets, [[2, 9, 8], [4, 0]])
})

test('device inventory exposes only booted, available iOS simulators', () => {
  const udid = '00000000-0000-4000-8000-000000000001'
  const device = { name: 'Demo iPhone', udid, state: 'Booted', isAvailable: true }
  assert.deepEqual(bootedIosSimulators({ devices: {
    'com.apple.CoreSimulator.SimRuntime.iOS-27-2': [
      device, { ...device, state: 'Shutdown' }, { ...device, isAvailable: false }, { ...device, udid: 'booted' },
    ],
    'com.apple.CoreSimulator.SimRuntime.watchOS-27-2': [device],
  } }), [{
    id: 'ios-simulator:' + udid, serial: udid, name: 'Demo iPhone 模拟器',
    version: '27.2', platform: 'ios', simulator: true, state: 'device',
  }])
})

test('HEVC fallback preserves parameter sets and all NAL units', () => {
  const configuration = new Uint8Array(30)
  configuration[21] = 3
  configuration[22] = 1
  configuration.set([32, 0, 1, 0, 2, 7, 8], 23)
  const { sets, lengthBytes } = hevcConfigurationAnnexB(configuration)
  assert.deepEqual([...Buffer.concat(sets)], [0, 0, 0, 1, 7, 8])
  const sample = Buffer.from([0, 0, 0, 2, 9, 10, 0, 0, 0, 1, 11])
  assert.deepEqual([...Buffer.concat([...hevcSampleAnnexB(sample, lengthBytes)])],
    [0, 0, 0, 1, 9, 10, 0, 0, 0, 1, 11])
})

test('AVC codec is derived from screencast SPS, including a 4-byte start code', () => {
  assert.equal(avcCodec(Uint8Array.of(0, 0, 0, 1, 0x67, 0x64, 0x00, 0x28)), 'avc1.640028')
})

test('touches outside the video are rejected and rotation is reversed', () => {
  const rect = { left: 10, top: 0, width: 400, height: 400 }
  assert.equal(pointOnFrame(100, 200, rect, 100, 200), null)
  assert.deepEqual(pointOnFrame(210, 200, rect, 100, 200), { x: 0.5, y: 0.5 })
  assert.deepEqual(unrotate({ x: 0.25, y: 0.8 }, 90), { x: 0.8, y: 0.75 })
})

test('annotation popup stays inside its preview and flips above a low selection', () => {
  const bounds = { left: 250, top: 100, width: 300, height: 400 }
  const frame = { left: 290, top: 120, width: 220, height: 350 }
  const form = { width: 200, height: 110 }
  const upper = { start: { x: 0.05, y: 0.13 }, end: { x: 0.12, y: 0.2 } }
  const lower = { start: { x: 0.88, y: 0.9 }, end: { x: 0.95, y: 0.96 } }
  assert.deepEqual(notePosition(frame, bounds, upper, form), { left: 8, top: 98 })
  assert.deepEqual(notePosition(frame, bounds, lower, form), { left: 92, top: 217 })
})

test('layout snapping prefers closer then smaller elements and exposes their distinct parent', () => {
  const container = { start: { x: 0.15, y: 0.15 }, end: { x: 0.8, y: 0.8 }, area: 0.4225, depth: 1 }
  const wrapper = { start: { x: 0.25, y: 0.4 }, end: { x: 0.5, y: 0.49 },
    area: 0.0225, parent: container, depth: 2 }
  const button = { ...wrapper, parent: wrapper, depth: 3 }
  const nodes = [container, wrapper, button]
  const radius = { x: 0.02, y: 0.015 }
  assert.equal(hitLayout(nodes, { x: 0.41, y: 0.44 }, radius), button)
  assert.equal(parentElement(button), container)
  assert.equal(hitLayout(nodes, { x: 0.41, y: 0.5 }, radius), container)
  assert.equal(hitLayout([button], { x: 0.41, y: 0.5 }, radius), button)
  assert.equal(hitLayout(nodes, { x: 0.02, y: 0.1 }, radius), null)
})

test('layout and selection overlays draw outlines without filling the phone pixels', () => {
  const operations = []
  const context = Object.fromEntries(['clearRect', 'save', 'restore', 'beginPath', 'rect', 'stroke', 'strokeRect']
    .map(method => [method, (...args) => operations.push([method, ...args])]))
  const canvas = { getContext: () => context }
  const frame = { width: 100, height: 200 }
  const node = { start: { x: 0.1, y: 0.2 }, end: { x: 0.5, y: 0.6 } }
  drawLayoutGrid(canvas, frame, [node, node], '#4789ff')
  assert.equal(operations.filter(([method]) => method === 'rect').length, 2)
  assert.equal(operations.filter(([method]) => method === 'stroke').length, 1)
  operations.length = 0
  drawAnnotationOverlay(canvas, frame, [], { highlight: node })
  assert.deepEqual(operations.map(([method]) => method),
    ['clearRect', 'save', 'strokeRect', 'strokeRect', 'restore'])
})

test('draft annotation sync retires a complete pair and leaves unrelated draft content alone', () => {
  const released = []
  const removed = []
  const annotations = createDraftAnnotations({
    releaseDraftAttachments: attachments => released.push(...attachments.map(({ id }) => id)),
  })
  const input = { draftRev: 1, draft: 'typed text', attachmentIds: ['other'], phase: 'plain' }
  const sources = new Map()
  const card = { isConnected: true, closest: () => null, querySelectorAll: () => sources.values() }
  const actions = {
    removeAttachment(id) { input.attachmentIds = input.attachmentIds.filter(existing => existing !== id) },
  }
  const unbind = annotations.bind('session', { card, actions, input: () => input })
  const links = [1, 2, 3].map(number => {
    const id = 'image-' + number
    const quoteText = '> note ' + number
    const summaryText = 'note with ' + id
    const button = { click() {
      input.draft = input.draft.replace('\n' + quoteText, '')
      sources.delete(id)
      input.draftRev++
    } }
    sources.set(id, {
      children: [{ textContent: summaryText }],
      closest: () => ({ querySelector: () => button }),
    })
    annotations.track('session', { attachments: [{ id }], draftRev: 2, quoteText, summaryText },
      () => removed.push(id))
    return { id, quoteText, button }
  })
  annotations.reconcile('session')
  assert.deepEqual(removed, [])

  input.draftRev = 2
  input.draft += '\n' + links.map(link => link.quoteText).join('\n')
  input.attachmentIds.push(...links.map(link => link.id))
  input.phase = 'sending'
  assert.throws(() => annotations.remove('session', links[0].id), /草稿正在提交/)
  assert.equal(sources.size, 3)
  input.phase = 'plain'

  annotations.remove('session', links[0].id)
  links[1].button.click()
  actions.removeAttachment(links[2].id)
  annotations.reconcile('session')
  annotations.reconcile('session')
  assert.equal(input.draft, 'typed text')
  assert.deepEqual(input.attachmentIds, ['other'])
  assert.deepEqual(released, links.map(link => link.id))
  assert.deepEqual(removed, released)
  unbind()
})

test('minor encoding differences match but a different page cannot reuse the layout', () => {
  const frozen = new Uint8Array(400).fill(16)
  const same = new Uint8Array(400).fill(21)
  const different = same.slice()
  different.fill(110, 0, 80)
  assert.equal(similarPixels(frozen, same), true)
  assert.equal(similarPixels(frozen, different), false)
})

test('scrcpy touch and UTF-8 packets use the expected wire fields', () => {
  const touch = androidInputPacket(validateInput({ kind: 'pointer', phase: 'down', x: 1, y: 0.5, width: 200, height: 400 }))
  assert.deepEqual([touch[0], touch[1], touch.readUInt32BE(10), touch.readUInt32BE(14),
    touch.readUInt16BE(18), touch.readUInt16BE(20)], [2, 0, 199, 200, 200, 400])
  const text = androidInputPacket(validateInput({ kind: 'text', text: '好' }))
  assert.equal(text[9], 1)
  assert.equal(text.readUInt32BE(10), 3)
  assert.equal(text.subarray(14).toString(), '好')
  assert.throws(() => validateInput({ kind: 'pointer', phase: 'down', x: 2, y: 0, width: 200, height: 400 }))
  assert.equal(hidUsage('KeyA'), 4)
  assert.equal(hidUsage('Digit0'), 39)
})

test('remote shortcuts only select available device buttons and preserve Android keycodes', () => {
  const combo = { altKey: true, shiftKey: true, ctrlKey: false, metaKey: false }
  assert.equal(shortcutKey({ ...combo, code: 'KeyB' }, Object.keys(androidButtons)), 'Back')
  assert.equal(shortcutKey({ ...combo, code: 'KeyB' }, Object.keys(iphoneButtons)), undefined)
  assert.equal(shortcutKey({ ...combo, shiftKey: false, code: 'KeyH' }, Object.keys(iphoneButtons)), undefined)
  assert.equal(shortcutKey({ ...combo, code: 'ArrowUp' }, Object.keys(iphoneButtons)), 'VolumeUp')
  assert.equal(shortcutKey({ ...combo, code: 'KeyP' }, Object.keys(androidButtons)), 'Power')
  assert.equal(shortcutKey({ ...combo, code: 'KeyV' }, Object.keys(androidButtons)), 'VolumeMute')
  assert.equal(shortcutKey({ ...combo, code: 'KeyP' }, Object.keys(iphoneButtons)), undefined)
  assert.equal(shortcutKey({ ...combo, code: 'KeyV' }, Object.keys(iphoneButtons)), undefined)
  for (const [key, value] of [['Back', 4], ['Home', 3], ['Menu', 82], ['RecentApps', 187],
    ['VolumeDown', 25], ['VolumeUp', 24], ['VolumeMute', 164], ['Power', 26], ['Lock', 223]]) {
    const packet = androidInputPacket(validateInput({ kind: 'key', key }))
    assert.deepEqual([packet.readUInt32BE(2), packet.readUInt32BE(16), packet[1], packet[15]], [value, value, 0, 1])
  }
})

test('device file paths accept literal names and reject traversal or invalid segments', () => {
  assert.deepEqual(filePath([]), [])
  assert.deepEqual(filePath(['Download', "测试 ' sample.txt"], true), ['Download', "测试 ' sample.txt"])
  for (const path of ['Download', [], ['..'], ['file/name'], ['file\\name'], ['bad\u0000name'], ['\ud800']]) {
    assert.throws(() => filePath(path, true), /路径无效/)
  }
})

test('input backpressure retains down and release around the newest move', async () => {
  let unlock
  const gate = new Promise(resolve => { unlock = resolve })
  const sent = []
  const queue = inputQueue(async event => {
    sent.push(event)
    if (event.phase === 'down') await gate
  }, assert.fail)
  queue.push({ phase: 'down' })
  queue.push({ phase: 'move', x: 0.1 })
  queue.push({ phase: 'move', x: 0.5 })
  queue.push({ phase: 'up' })
  unlock()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(sent, [{ phase: 'down' }, { phase: 'move', x: 0.5 }, { phase: 'up' }])
})

test('device HTTP routes reject missing auth, remote clients and non-owner peers', async () => {
  const host = createMobileHost()
  try {
    for (const [peer, address, header] of [
      [null, '127.0.0.1', '1'],
      [{ principal: { kind: 'viewer' } }, '127.0.0.1', '1'],
      [{ principal: { kind: 'owner' } }, '192.0.2.1', '1'],
      [{ principal: { kind: 'owner' } }, '127.0.0.1', undefined],
    ]) {
      let code
      await host.handler({ socket: { remoteAddress: address }, headers: { 'x-dsh-mobile-preview': header } },
        { writeHead: status => { code = status }, end() {} }, peer)
      assert.equal(code, 403)
    }
  } finally {
    await host.close()
  }
})

async function setupRequest(host, options) {
  const request = Object.assign(Readable.from([Buffer.from(JSON.stringify(options))]), {
    socket: { remoteAddress: '127.0.0.1' },
    headers: { 'x-dsh-mobile-preview': '1', 'content-type': 'application/json' },
    url: '/api/mobile-dev-preview/setup', method: 'POST',
  })
  let code, message
  await host.handler(request, {
    writeHead: status => { code = status },
    end: result => { message = JSON.parse(result) },
  }, { id: 'owner', principal: { kind: 'owner' } })
  return { code, message }
}

test('setup only dispatches predefined actions', async () => {
  const host = createMobileHost()
  try {
    for (const options of [{ platform: 'other' }, { action: 'toString' }]) {
      const { code, message } = await setupRequest(host, { ...options, url: 'https://example.invalid/tool' })
      assert.equal(code, 422)
      assert.equal(message.error, '不支持此环境操作。')
    }
  } finally {
    await host.close()
  }
})

test('iPhone setup mounts the developer image only on the selected USB device',
  { skip: process.platform === 'win32' }, async () => {
    const directory = await mkdtemp(join(tmpdir(), 'mobile-setup-test-'))
    const binary = join(directory, 'pymobiledevice3')
    const log = join(directory, 'mount.json')
    const host = createMobileHost({ pymobiledevice3Path: binary, toolsDir: directory })
    try {
      await writeFile(binary, `#!${process.execPath}\n` + `
const { writeFileSync } = require('node:fs')
const args = process.argv.slice(2)
if (args.join(' ') === 'version') console.log('11.75.0')
else if (args.join(' ') === 'usbmux list --usb') {
  console.log(JSON.stringify([{ Identifier: 'device-a' }, { Identifier: 'device-b' }]))
} else if (args[0] === 'mounter' && args[1] === 'auto-mount') {
  writeFileSync(${JSON.stringify(log)}, JSON.stringify(args))
} else process.exit(1)
`, { mode: 0o700 })
      const missing = await setupRequest(host, { action: 'mount', deviceId: 'ios:disconnected' })
      assert.equal(missing.code, 422)
      await assert.rejects(readFile(log), { code: 'ENOENT' })

      const mounted = await setupRequest(host, { action: 'mount', deviceId: 'ios:device-b' })
      assert.equal(mounted.code, 200)
      assert.equal(mounted.message.ios.canMount, true)
      assert.deepEqual(JSON.parse(await readFile(log, 'utf8')), ['mounter', 'auto-mount', '--udid=device-b'])
    } finally {
      await host.close()
      await rm(directory, { recursive: true, force: true })
    }
  })

test('configured WDA uses an existing local session and never starts or destroys it', async () => {
  const calls = []
  const server = createServer(async (request, response) => {
    const buffers = []
    for await (const chunk of request) buffers.push(chunk)
    const raw = Buffer.concat(buffers).toString()
    calls.push([request.method, request.url, raw ? JSON.parse(raw) : null])
    const value = request.url.endsWith('/window/rect') ? { width: 400, height: 800 } :
      request.url.endsWith('/screenshot') ? Buffer.from([0x89, 0x50]).toString('base64') : {}
    response.end(JSON.stringify({ value }))
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    assert.throws(() => wdaTargets({ a: { url: 'http://192.0.2.1:8100', sessionId: 'owned' } }))
    const devices = wdaTargets({ a: { url: 'http://127.0.0.1:' + server.address().port, sessionId: 'owned' } })
    const signal = AbortSignal.timeout(5000)
    const connection = await startWda(devices.a, signal)
    await connection.screenshot(signal)
    await connection.input({ kind: 'pointer', phase: 'down', x: 0.25, y: 0.5 })
    await connection.input({ kind: 'pointer', phase: 'up', x: 0.5, y: 0.8 })
    await connection.input({ kind: 'key', key: 'VolumeUp' })
    await assert.rejects(connection.input({ kind: 'key', key: 'Menu' }))
    connection.close()
    assert.deepEqual(calls.map(([method, path]) => [method, path]), [
      ['GET', '/session/owned'], ['GET', '/session/owned/screenshot'], ['GET', '/session/owned/window/rect'],
      ['POST', '/session/owned/actions'], ['POST', '/session/owned/wda/pressButton'],
    ])
    assert.deepEqual(calls.at(-1)[2], { name: 'volumeup' })
    const moves = calls.at(-2)[2].actions[0].actions.filter(action => action.type === 'pointerMove')
    assert.deepEqual(moves.map(({ x, y }) => [x, y]), [[100, 400], [200, 640]])
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})

test('reconnecting replaces an old preview and stops renewing abandoned sessions', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'] })
  const wda = createServer((_, response) => response.end('{"value":{}}')).listen(0, '127.0.0.1')
  t.after(() => new Promise(resolve => wda.close(resolve)))
  await once(wda, 'listening')
  const host = createMobileHost({
    wdaTargets: { 'test-reconnect': { url: 'http://127.0.0.1:' + wda.address().port, sessionId: 'external' } },
  })
  t.after(() => host.close())
  const relay = createServer((request, response) => {
    void host.handler(request, response, { id: request.headers['test-window'], principal: { kind: 'owner' } })
  }).listen(0, '127.0.0.1')
  t.after(() => new Promise(resolve => relay.close(resolve)))
  await once(relay, 'listening')
  function request(path, window, method, body) {
    return fetch('http://127.0.0.1:' + relay.address().port + '/api/mobile-dev-preview/sessions' + path, {
      method, headers: { 'x-dsh-mobile-preview': '1', 'test-window': window, 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    })
  }
  const open = (window, replace) => request('', window, 'POST', { deviceId: 'ios:test-reconnect', replace })
  const heartbeat = (id, window) => request('/' + id + '/heartbeat', window, 'POST')

  const old = await open('old-window')
  assert.equal(old.status, 201)
  const first = (await old.json()).id
  assert.equal((await open('reopened-window', false)).status, 409)
  assert.equal((await heartbeat(first, 'reopened-window')).status, 404)

  const replacement = await open('reopened-window', true)
  assert.equal(replacement.status, 201)
  const second = (await replacement.json()).id
  assert.notEqual(first, second)
  assert.equal((await request('/' + first, 'old-window', 'DELETE')).status, 404)

  t.mock.timers.tick(20000)
  assert.equal((await heartbeat(second, 'reopened-window')).status, 204)
  t.mock.timers.tick(20000)
  assert.equal((await open('third-window', false)).status, 409)
  t.mock.timers.tick(5000)
  assert.equal((await heartbeat(second, 'reopened-window')).status, 404)
  assert.equal((await open('third-window', false)).status, 201)
})

test('client locales keep zh and en keys aligned and localize host strings', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  for (const key of Object.keys(zh)) {
    assert.equal(typeof zh[key], 'string')
    assert.equal(typeof en[key], 'string')
    assert.ok(zh[key].length > 0, `empty zh key: ${key}`)
    assert.ok(en[key].length > 0, `empty en key: ${key}`)
  }
  const tEn = createTranslator(en)
  const tZh = createTranslator(zh)
  assert.equal(tEn('popup.aria', { id: 3 }), 'Note for annotation 3')
  assert.equal(tZh('popup.aria', { id: 3 }), '标注 3 备注')
  assert.equal(displayDeviceName({ name: 'iPhone 17 模拟器', simulator: true }, tEn), 'iPhone 17 Simulator')
  assert.equal(displayDeviceName({ name: 'iPhone 17 模拟器', simulator: true }, tZh), 'iPhone 17 模拟器')
  assert.equal(displayFileRoot('共享存储', tEn), 'Shared storage')
  assert.equal(displayFileRoot('模拟器媒体', tEn), 'Simulator Media')
  assert.equal(displayFileRoot('iPhone 媒体', tEn), 'iPhone Media')
  assert.equal(localizeMessage('找不到 Android SDK 的 adb。', tEn), 'Could not find Android SDK adb.')
  assert.equal(localizeMessage('Android · 找不到 Android SDK 的 adb。', tEn), 'Android · Could not find Android SDK adb.')
  assert.equal(localizeMessage('iPhone 输入失败，状态 502', tEn), 'iPhone input failed with status 502')
  assert.equal(localizeMessage('找不到 Android SDK 的 adb。', tZh), '找不到 Android SDK 的 adb。')
})
