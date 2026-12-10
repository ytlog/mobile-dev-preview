// Attach to an existing local WebDriverAgent session. Its creator owns its lifetime.
import { wdaButtons } from './device-commands.js'

const LOOPBACK = new Set(['127.0.0.1', '[::1]', 'localhost'])

export function wdaTargets(source) {
  if (!source) return {}
  const targets = typeof source === 'string' ? JSON.parse(source) : source
  return Object.fromEntries(Object.entries(targets).map(([udid, target]) => {
    const url = new URL(target.url)
    if (url.protocol !== 'http:' || !LOOPBACK.has(url.hostname) || url.username || url.password ||
        url.search || url.hash || !/^[a-z0-9-]+$/i.test(udid) ||
        typeof target.sessionId !== 'string' || !/^[a-z0-9_.-]{1,128}$/i.test(target.sessionId)) {
      throw new Error('WDA 需要本机 HTTP 地址和已有的会话 ID。')
    }
    return [udid, { url: url.href.replace(/\/$/, ''), sessionId: target.sessionId }]
  }))
}

export async function startWda(target, signal) {
  const root = target.url + '/session/' + encodeURIComponent(target.sessionId)
  let gesture
  async function call(path, body, requestSignal = signal) {
    const response = await fetch(root + path, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'content-type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.any([requestSignal, AbortSignal.timeout(3500)]),
    })
    const data = await response.json()
    if (!response.ok || data.value?.error) throw new Error(data.value?.message || 'WDA 会话不可用。')
    return data.value
  }
  // An authenticated caller explicitly provides the external session; check it without creating a new one.
  await call('')
  return {
    mode: 'wda',
    buttons: Object.keys(wdaButtons),
    async screenshot(requestSignal) {
      const picture = Buffer.from(await call('/screenshot', undefined, requestSignal), 'base64')
      if (picture[0] !== 0x89 || picture[1] !== 0x50) throw new Error('WDA 未返回 PNG 截图。')
      return picture
    },
    async input(input) {
      if (input.kind === 'key' && Object.hasOwn(wdaButtons, input.key)) {
        return call('/wda/pressButton', { name: wdaButtons[input.key] })
      }
      if (input.kind !== 'pointer') throw new Error('当前 WDA 会话支持触控。')
      if (input.phase === 'down') {
        gesture = { first: input, started: Date.now() }
        return
      }
      if (input.phase !== 'up' || !gesture) return
      const { first, started } = gesture
      gesture = undefined
      let size
      try { size = await call('/window/rect') } catch { size = await call('/window/size') }
      if (!(size.width > 0 && size.height > 0)) throw new Error('WDA 未报告屏幕尺寸。')
      const move = (point, duration) => ({
        type: 'pointerMove', origin: 'viewport', duration,
        x: Math.min(size.width - 1, Math.round(point.x * size.width)),
        y: Math.min(size.height - 1, Math.round(point.y * size.height)),
      })
      const duration = Math.min(1500, Math.max(50, Date.now() - started))
      const stationary = Math.hypot(first.x - input.x, first.y - input.y) < 0.009
      return call('/actions', { actions: [{
        type: 'pointer', id: 'dsh-mobile-finger', parameters: { pointerType: 'touch' },
        actions: [move(first, 0), { type: 'pointerDown', button: 0 },
          stationary ? { type: 'pause', duration } : move(input, duration),
          { type: 'pointerUp', button: 0 }],
      }] })
    },
    close() { gesture = undefined },
  }
}
