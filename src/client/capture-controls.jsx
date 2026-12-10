import React, { useEffect, useState } from 'react'
import {
  Button, Menu, IconFolderOpenOutlineRegular, IconScreenshotOutlineRegular, IconStopFillRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'

function elapsedLabel(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':')
}

export function CaptureControls({
  ready, canRecord, canOpenCamera, openingCamera, recording, hasFiles, filesOpen, onAction, onStop,
}) {
  const [open, setOpen] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (!recording || recording.saving) return
    function update() { setElapsed(Math.floor((Date.now() - recording.started) / 1000)) }
    update()
    const timer = setInterval(update, 300)
    return () => clearInterval(timer)
  }, [recording])

  const items = []
  if (ready) {
    items.push({ id: 'screenshot', label: '保存截图（PNG）' })
    if (canRecord && !recording) items.push({ id: 'record', label: '开始录屏' })
    if (canOpenCamera) items.push({ id: 'camera', label: openingCamera ? '正在打开相机…' : '打开相机', disabled: openingCamera })
  }
  if (hasFiles) {
    if (items.length) items.push({ id: 'files-separator', type: 'separator' })
    items.push({ id: 'files', label: filesOpen ? '关闭设备文件' : '设备文件',
      icon: <IconFolderOpenOutlineRegular size={15} /> })
  }

  return <>
    <Menu open={open} onClose={() => setOpen(false)} onSelect={id => { setOpen(false); onAction(id) }}
      align="end" portal autoFocus
      items={items}
      anchor={<Button size="sm" aria-haspopup="menu" aria-expanded={open}
        icon={<IconScreenshotOutlineRegular size={15} />} onClick={() => setOpen(!open)}>采集</Button>} />
    {recording && <Button size="sm" className="mdp-recording" aria-label={recording.saving ? undefined : '停止录屏'}
      title={recording.saving ? undefined : '停止并保存录屏'} disabled={recording.saving}
      icon={<IconStopFillRegular size={13} />} onClick={onStop}>
      {recording.saving ? '正在保存…' : '录制中 ' + elapsedLabel(elapsed)}
    </Button>}
  </>
}
