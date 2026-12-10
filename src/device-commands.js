const shortcuts = {
  Back: { label: '返回', code: 'KeyB', hint: 'B' },
  Home: { label: '主屏幕', code: 'KeyH', hint: 'H' },
  Menu: { label: '菜单', code: 'KeyM', hint: 'M' },
  RecentApps: { label: '最近任务', code: 'KeyS', hint: 'S' },
  VolumeDown: { label: '降低音量', code: 'ArrowDown', hint: '↓' },
  VolumeUp: { label: '提高音量', code: 'ArrowUp', hint: '↑' },
  VolumeMute: { label: '切换静音', code: 'KeyV', hint: 'V' },
  Power: { label: '电源键（短按）', code: 'KeyP', hint: 'P' },
  Lock: { label: '锁屏', code: 'KeyL', hint: 'L' },
}

export const deviceCommand = key => shortcuts[key]

export const androidButtons = Object.freeze({
  Back: 4, Home: 3, Menu: 82, RecentApps: 187,
  VolumeDown: 25, VolumeUp: 24, VolumeMute: 164, Power: 26, Lock: 223,
})

export const iphoneButtons = Object.freeze({
  Home: 'home', VolumeDown: 'volume-down', VolumeUp: 'volume-up', Lock: 'lock',
})

export const wdaButtons = Object.freeze({ Home: 'home', VolumeDown: 'volumedown', VolumeUp: 'volumeup' })

export function shortcutKey(event, buttons) {
  if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return undefined
  return buttons.find(key => shortcuts[key]?.code === event.code)
}
