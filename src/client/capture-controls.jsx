import React, { useEffect, useState } from 'react'
import {
  Button, Menu, IconFolderOpenOutlineRegular, IconScreenshotOutlineRegular, IconStopFillRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { defaultT } from './locales.js'

function elapsedLabel(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':')
}

export function CaptureControls({
  ready, canRecord, canOpenCamera, openingCamera, recording, hasFiles, filesOpen, onAction, onStop, t = defaultT,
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
    items.push({ id: 'screenshot', label: t('capture.screenshot') })
    if (canRecord && !recording) items.push({ id: 'record', label: t('capture.record') })
    if (canOpenCamera) items.push({ id: 'camera', label: openingCamera ? t('capture.openingCamera') : t('capture.camera'), disabled: openingCamera })
  }
  if (hasFiles) {
    if (items.length) items.push({ id: 'files-separator', type: 'separator' })
    items.push({ id: 'files', label: filesOpen ? t('capture.closeFiles') : t('capture.files'),
      icon: <IconFolderOpenOutlineRegular size={15} /> })
  }

  return <>
    <Menu open={open} onClose={() => setOpen(false)} onSelect={id => { setOpen(false); onAction(id) }}
      align="end" portal autoFocus
      items={items}
      anchor={<Button size="sm" aria-haspopup="menu" aria-expanded={open}
        icon={<IconScreenshotOutlineRegular size={15} />} onClick={() => setOpen(!open)}>{t('capture.menu')}</Button>} />
    {recording && <Button size="sm" className="mdp-recording" aria-label={recording.saving ? undefined : t('capture.stopRecordingAria')}
      title={recording.saving ? undefined : t('capture.stopRecordingTitle')} disabled={recording.saving}
      icon={<IconStopFillRegular size={13} />} onClick={onStop}>
      {recording.saving ? t('capture.saving') : t('capture.recording', { elapsed: elapsedLabel(elapsed) })}
    </Button>}
  </>
}
