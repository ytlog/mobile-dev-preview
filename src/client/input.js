import { defaultT } from './locales.js'

const HID_KEYS = Object.freeze({
  Enter: 40, Escape: 41, Backspace: 42, Tab: 43, Space: 44,
  Minus: 45, Equal: 46, BracketLeft: 47, BracketRight: 48, Backslash: 49,
  Semicolon: 51, Quote: 52, Backquote: 53, Comma: 54, Period: 55, Slash: 56,
  Delete: 76, ArrowRight: 79, ArrowLeft: 80, ArrowDown: 81, ArrowUp: 82,
  ControlLeft: 224, ShiftLeft: 225, AltLeft: 226, MetaLeft: 227,
  ControlRight: 228, ShiftRight: 229, AltRight: 230, MetaRight: 231,
})

export function hidUsage(code) {
  if (/^Key[A-Z]$/.test(code)) return code.charCodeAt(3) - 65 + 4
  if (/^Digit[1-9]$/.test(code)) return Number(code[5]) + 29
  if (code === 'Digit0') return 39
  return Object.hasOwn(HID_KEYS, code) ? HID_KEYS[code] : undefined
}

// Keep down and up ordered with the newest movement while the Host is busy.
export function inputQueue(send, fault, t = defaultT) {
  const pending = []
  let running = false
  let closed = false
  async function drain() {
    if (running) return
    running = true
    try {
      while (pending.length && !closed) {
        await send(pending.shift())
      }
    } catch (error) {
      pending.splice(0)
      fault(error)
    } finally {
      running = false
    }
  }
  return {
    push(event) {
      if (closed) return
      const tail = pending.at(-1)
      if (event.phase === 'move' && tail?.phase === 'move') {
        pending[pending.length - 1] = event
      } else if (pending.length >= 24) {
        pending.splice(0)
        fault(new Error(t('error.inputBacklog')))
        return
      } else pending.push(event)
      void drain()
    },
    close() { closed = true; pending.splice(0) },
  }
}
