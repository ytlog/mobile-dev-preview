import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button, Input, Menu, StateDot, Tooltip, formatQuoteText } from '@deepseek-ai/dsh-client-ui-primitives'
import { deviceCommand, shortcutKey } from '../device-commands.js'
import { AnnotationPopup } from './annotation-popup.jsx'
import { canRecordCanvas, canvasBlob, captureFilename, downloadBlob, recordCanvas } from './capture.js'
import { CaptureControls } from './capture-controls.jsx'
import { DeviceFiles } from './device-files.jsx'
import { createDraftAnnotations } from './draft-annotations.js'
import { drawAnnotationOverlay, drawLayoutGrid, drawMarkers, pointOnFrame, unrotate } from './geometry.js'
import {
  ChevronDownIcon, ChevronLeftIcon, CopyIcon, CursorIcon, DownloadIcon, EditIcon, EllipsisIcon,
  LayersIcon, RefreshIcon, SettingsIcon, TrashIcon, WarningIcon,
} from './icons.jsx'
import { hidUsage, inputQueue } from './input.js'
import { androidLayout, hitLayout, layoutTitle, matchesFrozenFrame, parentElement } from './layout.js'
import { PreviewGlyph } from './preview-glyph.jsx'
import { LOCALE_NS, defaultT, displayDeviceName, en, localizeMessage, zh } from './locales.js'
import { SetupPanel } from './setup-panel.jsx'
import { style } from './style.js'
import { monitorVideo } from './video.js'

const PACKAGE = 'dsh-mobile-dev-preview'
const KIND = 'mobile-dev-preview'
const API = '/api/mobile-dev-preview'
const SNAPSHOT_MODES = new Set(['snapshot', 'wda', 'simulator'])
const REFRESHING_SNAPSHOTS = new Set(['wda', 'simulator'])
export const name = KIND
export const inject = ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'conversation']

async function request(path, options = {}) {
  const headers = { 'x-dsh-mobile-preview': '1' }
  if (options.body !== undefined) headers['content-type'] = 'application/json'
  return fetch(API + path, { ...options, headers })
}

async function json(path, options, t = defaultT) {
  const response = await request(path, options)
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw Object.assign(new Error(result.error || t('error.serviceStatus', { status: response.status })), { status: response.status })
  }
  return result
}

const post = (path, data, options, t) => json(path, { method: 'POST', body: JSON.stringify(data), ...options }, t)
const remove = async (info) => {
  if (info) await json('/sessions/' + info.id, {
    method: 'DELETE', keepalive: true, signal: AbortSignal.timeout(5000),
  }).catch(() => {})
}
function deviceDetail(device, devices, t = defaultT) {
  const platform = device.platform === 'android' ? 'Android' : 'iOS'
  const duplicate = devices.some(other => other.id !== device.id &&
    other.platform === device.platform && other.name === device.name)
  const system = [platform, device.version].filter(Boolean).join(' · ')
  const tail = duplicate ? device.serial.slice(-6) : ''
  return { system, tail, label: tail ? t('device.tailLabel', { system, tail }) : system }
}

function deviceStatus(device, connectedId, t = defaultT) {
  if (device.id === connectedId) return { label: t('device.status.connected'), state: 'done' }
  if (device.state === 'unauthorized') return { label: t('device.status.unauthorized'), state: 'warning' }
  if (device.state !== 'device') return { label: device.state === 'offline' ? t('device.status.offline') : t('device.status.notReady'), state: 'idle' }
}

function ToolButton({ label, icon, ...props }) {
  return <Tooltip label={label} side="bottom" delayMs={450} portal>
    <Button size="sm" className="mdp-icon-button" aria-label={label} icon={icon} {...props} />
  </Tooltip>
}

function DeviceButtons({ buttons, onPress, t = defaultT }) {
  const [open, setOpen] = useState(false)
  const navigation = buttons.filter(key => ['Back', 'Home', 'Menu', 'RecentApps'].includes(key))
  const hardware = buttons.filter(key => !navigation.includes(key))
  const modifiers = /^Mac/.test(navigator.platform) ? ['⌥', '⇧'] : ['Alt', 'Shift']
  return <div className="mdp-device-buttons" role="group" aria-label={t('buttons.group')}>
    {navigation.map(key => {
      const { hint } = deviceCommand(key)
      return <Button size="sm" key={key} title={'Alt/Option + Shift + ' + hint}
        aria-keyshortcuts={'Alt+Shift+' + hint} onClick={() => onPress(key)}>{t('key.' + key)}</Button>
    })}
    {!!hardware.length && <Menu open={open} onClose={() => setOpen(false)}
      onSelect={key => { setOpen(false); onPress(key) }} portal autoFocus
      anchor={<Button size="sm" aria-haspopup="menu" aria-expanded={open}
        icon={<EllipsisIcon size={15} />} onClick={() => setOpen(!open)}>{t('buttons.hardware')}</Button>}
      items={hardware.map(key => {
        const { code, hint } = deviceCommand(key)
        return { id: key, label: t('key.' + key), shortcut: { keys: [...modifiers, hint],
          aria: 'Alt+Shift+' + (code.startsWith('Arrow') ? code : hint) } }
      })} />}
  </div>
}

function DeviceState({ label, state }) {
  return <span className="mdp-device-state">
    <StateDot state={state} size={state === 'ongoing' ? 10 : 6} />{label}
  </span>
}

function DeviceDetail({ system, tail, t = defaultT }) {
  return <span className="mdp-device-detail" data-has-tail={!!tail}>
    <span className="mdp-device-system">{system}</span>
    {tail && <><span className="mdp-device-tail-label">{t('device.tail')}</span>{tail}</>}
  </span>
}

function DevicePicker({ devices, selected, choice, connectedId, disabled, marking, activity, activityState, onSelect, t = defaultT }) {
  const [open, setOpen] = useState(false)
  const title = selected ? displayDeviceName(selected, t) : (choice ? t('device.disconnected') : t('device.select'))
  const identity = selected && deviceDetail(selected, devices, t)
  const description = [title, identity?.label, activity].filter(Boolean).join(' · ')
  const items = devices.map(device => {
    const state = deviceStatus(device, connectedId, t)
    const detail = deviceDetail(device, devices, t)
    const name = displayDeviceName(device, t)
    return { id: device.id, disabled: device.state !== 'device', icon: <PreviewGlyph size={14} />,
      label: <span className="mdp-device-line" title={[name, detail.label, state?.label].filter(Boolean).join(' · ')}>
        <span className="mdp-device-name">{name}</span>
        <DeviceDetail {...detail} t={t} />
        {state && <DeviceState {...state} />}
      </span>,
    }
  })
  return <Menu className="mdp-device-picker" listClassName="mdp-device-menu" open={open && !disabled}
    onClose={() => setOpen(false)}
    onSelect={id => { setOpen(false); onSelect(id) }} selectedId={choice}
    portal autoFocus minWidthFromAnchor maxVisibleRows={5} items={items}
    anchor={<Button variant="outline" className="mdp-device-trigger"
      aria-label={t('device.select')} aria-description={selected ? description : undefined}
      aria-haspopup="menu" aria-expanded={open && !disabled} disabled={disabled}
      title={marking ? t('device.switchWhileMarking') : selected ? description : undefined}
      onClick={() => setOpen(value => !value)}>
      <PreviewGlyph size={14} className="mdp-device-icon" />
      <span className="mdp-device-line">
        <span className="mdp-device-name">{title}</span>
        {identity && <DeviceDetail {...identity} t={t} />}
        {activity && <DeviceState label={activity} state={activityState} />}
      </span>
      <ChevronDownIcon size={12} className="mdp-device-chevron" />
    </Button>} />
}

const deviceHeading = (device, t = defaultT) => displayDeviceName(device, t) + (device.version ? ' · iOS ' + device.version : '')
const elementDetail = mark => mark.element && [mark.element.type, mark.element.identifier].filter(Boolean).join(' · ')

function annotationText(device, annotations, t = defaultT) {
  const heading = t('draft.heading', { device: deviceHeading(device, t) })
  return heading + '\n' + (annotations.length
    ? annotations.map(mark => mark.id + '. ' + (mark.note || t('draft.noNote')) + (mark.element
      ? '\n' + t('draft.elementLine', { element: elementDetail(mark) }) : '')).join('\n')
    : t('draft.emptyNotes'))
}

function addDraft(ctx, actions, sessionId, blob, device, mark, t = defaultT) {
  const conversation = ctx.conversation
  if (typeof actions?.insertQuote !== 'function' || typeof conversation.createDrafts !== 'function' ||
      typeof conversation.releaseDraftAttachments !== 'function') {
    throw new Error(t('draft.composerUnavailable'))
  }
  const label = t('draft.label', { id: mark.id })
  const title = deviceHeading(device, t) + ' · ' + label
  const body = mark.note || t('draft.defaultBody')
  const filename = 'mobile-mark-' + mark.id + '-' + crypto.randomUUID().slice(0, 8) + '.png'
  const element = elementDetail(mark)
  const detail = [element, filename].filter(Boolean).join(' · ')
  const text = [title, t('draft.screenshotLine', { filename }), element && t('draft.elementPrefix', { element }), body].filter(Boolean).join('\n')
  const file = new File([blob], filename, { type: 'image/png' })
  const drafts = conversation.createDrafts(sessionId, [file], false)
  const ids = drafts.map(draft => draft.id)
  if (!actions.addAttachments(ids)) {
    conversation.releaseDraftAttachments(drafts)
    throw new Error(t('draft.submitting'))
  }
  try {
    if (!actions.insertQuote(text, { label, title, detail, body })) {
      throw new Error(t('draft.insertFailed'))
    }
  } catch (error) {
    for (const id of ids) actions.removeAttachment(id)
    conversation.releaseDraftAttachments(drafts)
    throw error
  }
  return {
    attachments: drafts, draftRev: actions.captureInsertion().draftRev,
    quoteText: formatQuoteText(text), summaryText: title + ' ' + detail,
  }
}

function Panel({ sessionId, useTabInfo, ctx, draftAnnotations, t = defaultT }) {
  const tRef = useRef(t)
  tRef.current = t
  const { tab } = useTabInfo()
  const [inventory, setInventory] = useState({ devices: [], errors: [], tools: {} })
  const [choice, setChoice] = useState('')
  const [connected, setConnected] = useState(null)
  const [mode, setMode] = useState('preview')
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [marks, setMarks] = useState([])
  const [pendingMark, setPendingMark] = useState(null)
  const [quoteError, setQuoteError] = useState('')
  const [activeMark, setActiveMark] = useState(null)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const [layout, setLayout] = useState([])
  const [layoutLoading, setLayoutLoading] = useState(false)
  const [layoutStatus, setLayoutStatus] = useState('')
  const [hovered, setHovered] = useState(null)
  const [showGrid, setShowGrid] = useState(false)
  const [environment, setEnvironment] = useState(null)
  const [setupOpen, setSetupOpen] = useState(false)
  const [setupChecking, setSetupChecking] = useState(false)
  const [setupRunning, setSetupRunning] = useState('')
  const [setupError, setSetupError] = useState('')
  const [setupNotice, setSetupNotice] = useState('')
  const [fileSession, setFileSession] = useState(null)
  const [recording, setRecording] = useState(null)
  const [cameraOpening, setCameraOpening] = useState(null)
  const activeRecording = useRef(null)
  const canvas = useRef(null)
  const gridCanvas = useRef(null)
  const annotationCanvas = useRef(null)
  const annotationFrame = useRef(0)
  const viewport = useRef(null)
  const visible = useRef(false)
  visible.current = tab.visible
  const operation = useRef(null)
  const releasing = useRef(null)
  const resumePreview = useRef(null)
  const frozen = useRef(null)
  const liveDuringMark = useRef(null)
  const draftDevice = useRef(null)
  const draftActive = useRef(false)
  const geometry = useRef({ rotation: 0 })
  const format = useRef({})
  const pointer = useRef(null)
  const keys = useRef(new Map())
  const heldShortcuts = useRef(new Set())
  const tentative = useRef(null)
  const layoutCapture = useRef(null)
  const nextMarkId = useRef(1)
  const inserting = useRef(false)
  const checkedEnvironment = useRef(false)

  async function refresh(signal) {
    try {
      const result = await json('/devices', { signal }, tRef.current)
      if (signal?.aborted) return
      setInventory(result)
      setChoice(previous => previous || result.devices.find(device => device.state === 'device')?.id || '')
    } catch (failure) {
      if (!signal?.aborted) setError(failure.message)
    }
  }

  async function checkEnvironment(signal, showWhenNeeded = false) {
    setSetupChecking(true)
    try {
      const report = await json('/setup', { signal }, tRef.current)
      if (signal?.aborted) return
      setEnvironment(report)
      if (showWhenNeeded && (report.android?.adb === 'missing' || report.android?.scrcpy === 'missing')) {
        setSetupOpen(true)
      }
      checkedEnvironment.current = true
    } catch (failure) {
      if (!signal?.aborted) setSetupError(failure.message)
    } finally {
      if (!signal?.aborted) setSetupChecking(false)
    }
  }

  async function runEnvironmentAction(action, deviceId) {
    if (setupRunning) return
    setSetupRunning(action)
    setSetupError('')
    setSetupNotice('')
    try {
      setEnvironment(await post('/setup', { action, deviceId }, undefined, tRef.current))
      if (action === 'mount') setSetupNotice('setup.iphonePrepared')
      await refresh()
    } catch (failure) {
      setSetupError(failure.message)
      await checkEnvironment()
    } finally {
      setSetupRunning('')
    }
  }

  useEffect(() => {
    if (!tab.visible || checkedEnvironment.current) return
    const abort = new AbortController()
    void checkEnvironment(abort.signal, true)
    return () => abort.abort()
  }, [tab.visible])

  useEffect(() => {
    if (!tab.visible || !setupOpen || !environment?.installing || setupRunning) return
    const abort = new AbortController()
    const timer = setTimeout(() => { void checkEnvironment(abort.signal) }, 1800)
    return () => { abort.abort(); clearTimeout(timer) }
  }, [tab.visible, setupOpen, environment, setupRunning])

  useEffect(() => {
    if (!tab.visible) return
    const abort = new AbortController()
    void refresh(abort.signal)
    const timer = setInterval(() => void refresh(abort.signal), 3500)
    return () => { abort.abort(); clearInterval(timer) }
  }, [tab.visible])

  function notice(message) { setStatus(message); setError('') }

  function finishRecording() {
    const active = activeRecording.current
    if (!active || active.stopping) return
    active.stopping = true
    setRecording(previous => previous && { ...previous, saving: true })
    active.stop()
  }

  async function capture(action) {
    const current = operation.current
    if (!current?.info || draftActive.current || !canPreview()) return
    if (action === 'files' && current.info.files) {
      const id = current.info.id
      setFileSession(open => open === id ? null : id)
      return
    }
    const source = canvas.current
    if (!source || !ready) return
    try {
      if (action === 'screenshot') {
        downloadBlob(await canvasBlob(source, tRef.current), captureFilename('screenshot', 'png'))
        setStatus(tRef.current('capture.screenshotSaved'))
      } else if (action === 'camera' && current.info.camera && cameraOpening !== current.info.id) {
        const id = current.info.id
        setCameraOpening(id)
        try {
          releaseInput()
          await post('/sessions/' + id + '/camera', {}, { signal: current.abort.signal }, tRef.current)
          if (operation.current === current) canvas.current?.focus({ preventScroll: true })
        } finally {
          setCameraOpening(previous => previous === id ? null : previous)
        }
      } else if (action === 'record' && !activeRecording.current && current.info.mode !== 'snapshot' && canRecordCanvas(source)) {
        const active = recordCanvas(source, tRef.current)
        activeRecording.current = active
        setRecording({ started: Date.now(), saving: false })
        try {
          const blob = await active.done
          const extension = blob.type.startsWith('video/mp4') ? 'mp4' : 'webm'
          downloadBlob(blob, captureFilename('recording', extension))
          setStatus(tRef.current('capture.recordingSaved'))
        } finally {
          activeRecording.current = null
          setRecording(null)
        }
      }
    } catch (failure) {
      if (action !== 'camera' || !current.abort.signal.aborted) setError(failure.message)
    }
  }

  function releaseInput() {
    const queue = operation.current?.queue
    if (pointer.current) queue?.push({ ...pointer.current.input, phase: 'up' })
    pointer.current = null
    if (keys.current.size) queue?.push({ kind: 'hid', usages: [] })
    keys.current.clear()
    heldShortcuts.current.clear()
  }

  function detach() {
    finishRecording()
    const previous = operation.current
    if (!previous) return releasing.current
    releaseInput()
    operation.current = null
    previous.queue?.close()
    if (!previous.info) previous.abort.abort()
    releasing.current = remove(previous.info).finally(() => previous.abort.abort())
    return releasing.current
  }

  function stop() {
    const released = detach()
    if (layoutCapture.current) {
      layoutCapture.current.abort()
      setLayoutLoading(false)
      setLayoutStatus('')
    }
    setConnected(null)
    setBusy(false)
    if (!draftActive.current) setReady(false)
    return released
  }

  function canPreview() {
    return visible.current && !document.hidden && !tab.signal.aborted
  }

  function suspendPreview() {
    const current = operation.current
    if (!current) return
    resumePreview.current = { device: current.device, snapshot: current.snapshot }
    void stop()
  }

  function updatePreviewVisibility() {
    if (!canPreview()) return suspendPreview()
    const previous = resumePreview.current
    resumePreview.current = null
    if (previous) void connect(previous.device, previous.snapshot, false)
  }

  useEffect(updatePreviewVisibility, [tab.visible])

  useEffect(() => {
    function dispose() {
      resumePreview.current = null
      layoutCapture.current?.abort()
      void detach()
    }
    document.addEventListener('visibilitychange', updatePreviewVisibility)
    window.addEventListener('pagehide', suspendPreview)
    window.addEventListener('pageshow', updatePreviewVisibility)
    tab.signal.addEventListener('abort', dispose)
    return () => {
      document.removeEventListener('visibilitychange', updatePreviewVisibility)
      window.removeEventListener('pagehide', suspendPreview)
      window.removeEventListener('pageshow', updatePreviewVisibility)
      tab.signal.removeEventListener('abort', dispose)
      dispose()
    }
  }, [tab.signal])

  useEffect(() => {
    const current = operation.current
    if (!connected || current?.info?.id !== connected.id) return
    const timer = setInterval(async () => {
      try {
        const response = await request('/sessions/' + connected.id + '/heartbeat', {
          method: 'POST', signal: AbortSignal.any([current.abort.signal, AbortSignal.timeout(4000)]),
        })
        await response.body?.cancel()
        if (response.status === 404 && operation.current === current) {
          setError(tRef.current('error.sessionClosed'))
          void stop()
        }
      } catch {
        // Retry on the next heartbeat if the local request was interrupted.
      }
    }, 5000)
    return () => clearInterval(timer)
  }, [connected?.id])

  function paint(frame) {
    const target = draftActive.current ? liveDuringMark.current : canvas.current
    if (!target) return
    const width = frame.displayWidth || frame.videoWidth || frame.width
    const height = frame.displayHeight || frame.videoHeight || frame.height
    if (!width || !height) return
    const native = format.current
    const rotation = native.width && native.height && ((native.width > native.height) === (width > height))
      ? ((native.rotation || 0) + 360) % 360 : 0
    const sideways = rotation === 90 || rotation === 270
    if (geometry.current.rotation !== rotation ||
        (geometry.current.width && geometry.current.width !== width) ||
        (geometry.current.height && geometry.current.height !== height)) releaseInput()
    geometry.current = { width, height, rotation, valid: true }
    const targetWidth = sideways ? height : width
    const targetHeight = sideways ? width : height
    if (target.width !== targetWidth) target.width = targetWidth
    if (target.height !== targetHeight) target.height = targetHeight
    const gc = target.getContext('2d')
    gc.save()
    gc.translate(targetWidth / 2, targetHeight / 2)
    gc.rotate(rotation * Math.PI / 180)
    gc.drawImage(frame, -width / 2, -height / 2)
    gc.restore()
    if (!draftActive.current) setReady(true)
  }

  async function grab(info = operation.current?.info) {
    const current = operation.current
    if (!info || current?.info !== info || current.grabbing || !SNAPSHOT_MODES.has(info.mode)) return
    current.grabbing = true
    try {
      const response = await request('/sessions/' + info.id + '/snapshot', { signal: current.abort.signal })
      if (!response.ok) throw new Error((await response.json()).error)
      const frame = await createImageBitmap(await response.blob())
      try { if (operation.current?.info === info) paint(frame) } finally { frame.close() }
    } catch (failure) {
      if (operation.current?.info === info) setError(failure.message)
    } finally {
      current.grabbing = false
    }
  }

  async function connect(device, snapshot = false, replace = true) {
    if (device?.state !== 'device' || !canPreview() || operation.current?.opening) return
    const released = stop()
    const abort = new AbortController()
    const current = { abort, device, snapshot, info: null, queue: null, opening: true }
    operation.current = current
    setBusy(true)
    notice(tRef.current('status.connecting', { name: displayDeviceName(device, tRef.current) }))
    try {
      await released
      if (operation.current !== current) return
      setText('')
      if (!draftActive.current) setMode('preview')
      format.current = {}
      geometry.current = { rotation: 0 }
      const info = await post('/sessions', { deviceId: device.id, snapshot, replace }, { signal: abort.signal }, tRef.current)
      if (operation.current !== current) { await remove(info); return }
      current.info = info
      current.queue = inputQueue(input => post('/sessions/' + info.id + '/input', input, undefined, tRef.current), failure => {
        if (operation.current === current) setError(failure.message)
      }, tRef.current)
      setConnected({ device, ...info })
      notice('')
      if (SNAPSHOT_MODES.has(info.mode)) {
        await grab(info)
      } else {
        const fail = (failure) => {
          if (operation.current !== current || abort.signal.aborted) return
          setError(failure.message)
          setStatus(tRef.current('status.previewStopped'))
          if (failure.message === tRef.current('error.hevcNeedsFfmpeg')) setSetupOpen(true)
          void stop()
        }
        void monitorVideo(info, request, abort.signal, frame => {
          if (operation.current === current) paint(frame)
        }, data => {
          if (operation.current !== current) return
          if (['width', 'height', 'rotation'].some(key => data[key] !== undefined && format.current[key] !== data[key])) {
            releaseInput()
            geometry.current.valid = false
          }
          format.current = { ...format.current, ...data }
        }, fail, tRef.current).then(() => fail(new Error(tRef.current('error.videoDisconnected'))), fail)
      }
    } catch (failure) {
      if (operation.current === current) {
        setError(failure.message)
        setStatus(tRef.current('status.connectFailed'))
        if (device.platform === 'android' && /scrcpy|Android SDK/.test(failure.message)) setSetupOpen(true)
        if (device.platform === 'ios' && failure.status !== 409) setSetupOpen(true)
        await stop()
      }
    } finally {
      if (operation.current === current) {
        current.opening = false
        setBusy(false)
      }
    }
  }

  async function readLayout(info, frame) {
    const abort = new AbortController()
    layoutCapture.current?.abort()
    layoutCapture.current = abort
    setLayoutLoading(true)
    try {
      const { xml, picture } = await json('/sessions/' + info.id + '/layout', { signal: abort.signal }, tRef.current)
      if (abort.signal.aborted) return
      const binary = atob(picture)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
      try {
        if (frozen.current !== frame || abort.signal.aborted) return
        if (!matchesFrozenFrame(frame, bitmap)) {
          setLayoutStatus(tRef.current('layout.frameChanged'))
          return
        }
        const nodes = androidLayout(xml, bitmap.width, bitmap.height, tRef.current)
        setLayout(nodes)
        setLayoutStatus(nodes.length ? '' : tRef.current('layout.empty'))
      } finally { bitmap.close() }
    } catch (failure) {
      if (!abort.signal.aborted && frozen.current === frame) {
        setLayoutStatus(tRef.current('layout.fallbackManual', { message: localizeMessage(failure.message, tRef.current) }))
      }
    } finally {
      if (layoutCapture.current === abort) {
        layoutCapture.current = null
        if (!abort.signal.aborted) setLayoutLoading(false)
      }
    }
  }

  function freeze() {
    if (!ready || !canvas.current || !connected) return
    finishRecording()
    setFileSession(null)
    releaseInput()
    draftActive.current = true
    const source = canvas.current
    const image = document.createElement('canvas')
    image.width = source.width
    image.height = source.height
    image.getContext('2d').drawImage(source, 0, 0)
    frozen.current = image
    const live = document.createElement('canvas')
    live.width = source.width
    live.height = source.height
    live.getContext('2d').drawImage(source, 0, 0)
    liveDuringMark.current = live
    draftDevice.current = connected.device
    setMarks([])
    setActiveMark(null)
    setLayout([])
    setHovered(null)
    setLayoutStatus('')
    setMode('mark')
    notice('')
    if (connected.layout) void readLayout(connected, image)
  }

  function showLive() {
    layoutCapture.current?.abort()
    draftActive.current = false
    tentative.current = null
    frozen.current = null
    const live = liveDuringMark.current
    liveDuringMark.current = null
    setMarks([])
    setActiveMark(null)
    setLayout([])
    setLayoutLoading(false)
    setHovered(null)
    setLayoutStatus('')
    setMode('preview')
    setReady(!!connected && !!live)
    if (connected && live && canvas.current) drawMarkers(canvas.current, live, [])
    if (connected && SNAPSHOT_MODES.has(connected.mode)) void grab()
  }

  function currentPoint(event, outside = false, rect = canvas.current.getBoundingClientRect()) {
    return pointOnFrame(event.clientX, event.clientY, rect, canvas.current.width, canvas.current.height, outside)
  }

  function touch(point, phase) {
    const raw = unrotate(point, geometry.current.rotation)
    return { kind: 'pointer', phase, ...raw, width: geometry.current.width, height: geometry.current.height }
  }

  function snapAt(event, point, rect) {
    if (!point || !layout.length || event.shiftKey) return null
    const target = canvas.current
    const scale = Math.min(rect.width / target.width, rect.height / target.height)
    const element = hitLayout(layout, point, { x: 5 / (target.width * scale), y: 5 / (target.height * scale) })
    return event.altKey ? parentElement(element) : element
  }

  function drawSelection() {
    if (!frozen.current || !annotationCanvas.current) return
    const mark = tentative.current
    const drawn = pendingMark ? [...marks, pendingMark] :
      mark?.dragging ? [...marks, { ...mark, id: nextMarkId.current }] : marks
    drawAnnotationOverlay(annotationCanvas.current, frozen.current, drawn, {
      highlight: hovered,
      accent: getComputedStyle(canvas.current).color,
      activeId: activeMark,
    })
  }

  function scheduleSelection() {
    if (annotationFrame.current) return
    annotationFrame.current = requestAnimationFrame(() => {
      annotationFrame.current = 0
      drawSelection()
    })
  }

  function down(event) {
    if (!ready || event.button !== 0) return
    const queue = operation.current?.queue
    if (marking && (pendingMark || tentative.current)) return
    if (!marking && (!canTouch || !queue || !geometry.current.valid || pointer.current)) return
    const rect = canvas.current.getBoundingClientRect()
    const point = currentPoint(event, false, rect)
    if (!point) return
    event.preventDefault()
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    if (marking) {
      const element = snapAt(event, point, rect)
      setHovered(element)
      tentative.current = { id: event.pointerId, start: point, end: point,
        x: event.clientX, y: event.clientY, dragging: false, element }
    } else {
      const input = touch(point, 'down')
      pointer.current = { id: event.pointerId, input }
      queue.push(input)
    }
  }

  function move(event) {
    if (pendingMark || (!marking && pointer.current?.id !== event.pointerId)) return
    const rect = canvas.current.getBoundingClientRect()
    if (marking) {
      const mark = tentative.current
      if (mark?.id === event.pointerId) {
        const point = currentPoint(event, true, rect)
        if (!point) return
        mark.dragging ||= Math.hypot(event.clientX - mark.x, event.clientY - mark.y) >= 5
        if (mark.dragging) {
          mark.end = point
          setHovered(null)
          scheduleSelection()
        }
      } else {
        setHovered(snapAt(event, currentPoint(event, false, rect), rect))
      }
    } else {
      const point = currentPoint(event, true, rect)
      if (!point) return
      const input = touch(point, 'move')
      pointer.current.input = input
      operation.current?.queue?.push(input)
    }
  }

  function up(event, cancelled = false) {
    if (mode === 'mark' && tentative.current?.id === event.pointerId) {
      const mark = tentative.current
      tentative.current = null
      if (cancelled) {
        scheduleSelection()
      } else {
        const end = currentPoint(event, true) || mark.end
        const dragging = mark.dragging || Math.hypot(event.clientX - mark.x, event.clientY - mark.y) >= 5
        const element = dragging ? null : mark.element
        const start = element?.start || mark.start
        const id = nextMarkId.current
        setActiveMark(id)
        setHovered(null)
        setQuoteError('')
        setPendingMark({ id, start, end: element?.end || (dragging ? end : start),
          element: element ? { type: element.type, identifier: element.identifier, label: element.label } : undefined })
      }
    } else if (pointer.current?.id === event.pointerId) {
      const point = cancelled ? null : currentPoint(event, true)
      operation.current?.queue?.push(point ? touch(point, 'up') : { ...pointer.current.input, phase: 'up' })
      pointer.current = null
    }
  }

  useLayoutEffect(() => {
    if (mode === 'mark' && layout.length && frozen.current) {
      drawLayoutGrid(gridCanvas.current, frozen.current, layout, getComputedStyle(canvas.current).color)
    }
  }, [mode, layout])

  useLayoutEffect(() => {
    if (mode === 'mark') drawSelection()
    return () => {
      cancelAnimationFrame(annotationFrame.current)
      annotationFrame.current = 0
    }
  }, [marks, mode, hovered, activeMark, pendingMark])

  useEffect(() => {
    if (!tab.visible || !REFRESHING_SNAPSHOTS.has(connected?.mode) || mode === 'mark') return
    let running = true
    let timer
    async function tick() {
      await grab()
      if (running) timer = setTimeout(tick, 800)
    }
    timer = setTimeout(tick, 800)
    return () => { running = false; clearTimeout(timer) }
  }, [tab.visible, connected?.id, mode])

  function keyboard(event, pressed) {
    if (mode !== 'control' || !ready || !connected || event.nativeEvent.isComposing) return
    const queue = operation.current?.queue
    const shortcut = shortcutKey(event, connected.buttons || [])
    if (shortcut || heldShortcuts.current.has(event.code)) {
      event.preventDefault()
      event.stopPropagation()
      if (!pressed) heldShortcuts.current.delete(event.code)
      else if (!event.repeat && shortcut) {
        if (keys.current.size) {
          keys.current.clear()
          queue?.push({ kind: 'hid', usages: [] })
        }
        heldShortcuts.current.add(event.code)
        queue?.push({ kind: 'key', key: shortcut })
      }
      return
    }
    if (connected.mode === 'coredevice') {
      const usage = hidUsage(event.code)
      if (!usage) return
      event.preventDefault()
      event.stopPropagation()
      if (event.repeat) return
      if (pressed) keys.current.set(event.code, usage)
      else keys.current.delete(event.code)
      queue?.push({ kind: 'hid', usages: [...keys.current.values()] })
    } else if (pressed && connected.mode === 'scrcpy') {
      const supported = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Tab', 'Backspace', 'Delete', 'Escape']
      if (supported.includes(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault()
        event.stopPropagation()
        queue?.push({ kind: 'key', key: event.key })
      }
    }
  }

  async function addAnnotation(note) {
    const frame = frozen.current
    const device = draftDevice.current
    if (inserting.current || !pendingMark || !frame || !device) return
    const mark = { ...pendingMark, note }
    inserting.current = true
    setAdding(true)
    setQuoteError('')
    try {
      const image = document.createElement('canvas')
      drawMarkers(image, frame, [mark])
      const png = await canvasBlob(image, tRef.current)
      if (!visible.current || tab.signal.aborted || frozen.current !== frame) {
        throw new Error(tRef.current('draft.returnToSession'))
      }
      const link = addDraft(ctx, draftAnnotations.actions(sessionId), sessionId, png, device, mark, tRef.current)
      const attachmentId = draftAnnotations.track(sessionId, link, () => {
        setMarks(previous => previous.filter(item => item.attachmentId !== attachmentId))
        setActiveMark(previous => previous === mark.id ? null : previous)
      })
      nextMarkId.current++
      setMarks(previous => [...previous, { ...mark, attachmentId }])
      setPendingMark(null)
      notice(tRef.current('inspector.addedToDraft'))
    } catch (failure) {
      setQuoteError(failure.message)
    } finally {
      inserting.current = false
      setAdding(false)
    }
  }

  async function exportAnnotations(action) {
    if (!frozen.current || !draftDevice.current) return
    try {
      if (action === 'copy') {
        await navigator.clipboard.writeText(annotationText(draftDevice.current, marks, tRef.current))
        notice(tRef.current('inspector.copied'))
        return
      }
      const image = document.createElement('canvas')
      drawMarkers(image, frozen.current, marks)
      const png = await canvasBlob(image, tRef.current)
      downloadBlob(png, 'mobile-preview.png')
    } catch (failure) {
      setError(failure.message)
    }
  }

  const selected = inventory.devices.find(device => device.id === choice)
  const still = SNAPSHOT_MODES.has(connected?.mode)
  const canControl = ready && !!connected && (!still || connected.mode === 'wda')
  const marking = mode === 'mark'
  const canTouch = canControl && !marking
  const pending = busy || (!!connected && !ready)
  const activity = marking ? t('activity.frozen') : pending ? t('activity.connecting') : connected && ready ? (still ? t('activity.snapshot') : t('activity.live')) : ''
  const activityState = marking ? 'idle' : pending ? 'ongoing' : still ? 'idle' : activity ? 'done' : undefined
  const filesOpen = !marking && !!connected?.files && fileSession === connected.id
  return <section className="mdp-panel" aria-label={t('tab.title')}>
    <div className="mdp-toolbar">
      <DevicePicker devices={inventory.devices} selected={selected} choice={choice} marking={marking}
        connectedId={connected?.device.id} activity={activity} activityState={activityState}
        disabled={busy || marking || !inventory.devices.length} t={t}
        onSelect={id => {
          const next = inventory.devices.find(device => device.id === id)
          if (!next) return
          setChoice(next.id)
          if (connected && connected.device.id !== next.id) void connect(next)
        }} />
      <ToolButton label={t('toolbar.refresh')} icon={<RefreshIcon size={15} />} disabled={busy} onClick={() => refresh()} />
      <ToolButton label={t('toolbar.setup')} icon={<SettingsIcon size={15} />} aria-expanded={setupOpen}
        onClick={() => {
          setSetupOpen(!setupOpen)
          if (!setupOpen) { setSetupError(''); void checkEnvironment() }
        }} />
      {connected && <Button size="sm" className="mdp-disconnect" disabled={busy}
        onClick={async () => { await stop(); notice(t('toolbar.disconnectedNotice')) }}>{t('toolbar.disconnect')}</Button>}
    </div>
    {(connected || marking) && <div className="mdp-actionbar">
      <div className="mdp-modes" role="group" aria-label={t('mode.group')}>
        <Button size="sm" aria-pressed={mode === 'preview'} aria-label={marking ? t('mode.backToPreview') : t('mode.preview')} disabled={!!pendingMark}
          icon={marking ? <ChevronLeftIcon size={14} /> : undefined}
          onClick={() => {
            if (marking) showLive()
            else { releaseInput(); setMode('preview') }
          }}>{t('mode.preview')}</Button>
        <Button size="sm" icon={<CursorIcon size={14} />} aria-label={t('mode.controlAria')}
          disabled={marking || !canControl} aria-pressed={mode === 'control'} onClick={() => {
            setMode('control')
            canvas.current?.focus()
          }}>{t('mode.control')}</Button>
        <Button size="sm" icon={<EditIcon size={14} />} aria-label={t('mode.annotateAria')}
          aria-pressed={marking} disabled={!ready} onClick={() => { if (!marking) freeze() }}>{t('mode.annotate')}</Button>
      </div>
      <div className="mdp-context-actions">
        {marking && (layoutLoading || !!layout.length) && <Button size="sm" className="mdp-grid-toggle"
          icon={layoutLoading ? <StateDot state="ongoing" size={15} /> : <LayersIcon size={15} />}
          disabled={layoutLoading} aria-busy={layoutLoading} aria-pressed={showGrid}
          onClick={() => setShowGrid(!showGrid)}>{t('mode.layoutGrid')}</Button>}
        {!marking && still && <ToolButton label={t('mode.refreshSnapshot')} icon={<RefreshIcon size={15} />} onClick={() => grab()} />}
        {!marking && connected && (ready || connected.files) && <CaptureControls key={connected.id}
          ready={ready} canRecord={ready && connected.mode !== 'snapshot' && canRecordCanvas(canvas.current)}
          canOpenCamera={connected.camera} openingCamera={cameraOpening === connected.id}
          hasFiles={!!connected.files} filesOpen={filesOpen} t={t}
          recording={recording} onAction={capture} onStop={finishRecording} />}
      </div>
    </div>}
    {mode === 'control' && !!connected?.buttons?.length &&
      <DeviceButtons key={'buttons:' + connected.id} buttons={connected.buttons} t={t} onPress={key => {
        operation.current?.queue?.push({ kind: 'key', key })
        canvas.current?.focus({ preventScroll: true })
      }} />}
    {!!(error || inventory.errors.length) && <div className="mdp-feedback" role="alert">
      <WarningIcon size={15} />
      <span>{[error, ...inventory.errors].filter(Boolean).map(message => localizeMessage(message, t)).join('\n')}</span>
    </div>}
    {setupOpen && <SetupPanel report={environment} checking={setupChecking} error={setupError}
      running={setupRunning} notice={setupNotice && t(setupNotice)} t={t}
      androidReady={inventory.devices.some(device => device.platform === 'android' && device.state === 'device')}
      phones={inventory.devices.filter(device => device.platform === 'ios' && device.usb)} selectedId={selected?.id}
      initialTab={selected?.platform === 'ios' ? 'ios' : 'android'}
      onCheck={() => { setSetupError(''); setSetupNotice(''); void checkEnvironment(); void refresh() }}
      onAction={runEnvironmentAction} onClose={() => setSetupOpen(false)} />}
    {filesOpen && tab.visible && <DeviceFiles key={'files:' + connected.id} session={connected} load={(path, data, options) => post(path, data, options, tRef.current)} request={request} t={t}
      onClose={() => setFileSession(null)} />}
    {!marking && status && !pending && !error && <p className="mdp-notice mdp-status" role="status">{status}</p>}
    <div className="mdp-workspace" data-marking={marking}>
      <div className="mdp-viewport" ref={viewport}>
        <div className="mdp-stage" aria-busy={pending}>
          {!ready && <div className="mdp-placeholder">
            <div className="mdp-placeholder-icon">{pending ? <StateDot state="ongoing" size={21} /> :
              <PreviewGlyph size={24} />}</div>
            <strong>{pending ? t('stage.connecting') : inventory.devices.length ? t('stage.readyTitle') : t('stage.emptyTitle')}</strong>
            {pending ? <span>{t('stage.waitingFrame')}</span> : selected?.state === 'device' ? <div className="mdp-connect-actions">
              <Button size="sm" variant="primary" aria-label={t('stage.connectAria')} onClick={() => connect(selected)}>{t('stage.connect')}</Button>
              {selected.platform === 'ios' && !selected.simulator && inventory.tools.goIos && <Button size="sm" variant="outline"
                onClick={() => connect(selected, true)}>{t('stage.snapshotOnly')}</Button>}
            </div> : <span>{t('stage.emptyHint')}</span>}
          </div>}
          <div className="mdp-frame" hidden={!ready}>
            <canvas ref={canvas} className="mdp-surface" data-mode={mode} data-interactive={canTouch}
              tabIndex={0} aria-label={t('stage.surfaceAria')} onPointerDown={down} onPointerMove={move}
              aria-description={canTouch ? t('stage.surfaceInteractive') : undefined}
              onPointerLeave={() => { if (marking) setHovered(null) }}
              onPointerUp={event => up(event)} onPointerCancel={event => up(event, true)}
              onLostPointerCapture={event => up(event, true)} onKeyDown={event => keyboard(event, true)}
              onKeyUp={event => keyboard(event, false)} onBlur={releaseInput} />
            <canvas ref={gridCanvas} className="mdp-overlay" aria-hidden="true" hidden={!marking || !showGrid || !layout.length} />
            <canvas ref={annotationCanvas} className="mdp-overlay" aria-hidden="true" hidden={!marking} />
          </div>
        </div>
        {marking && <div className="mdp-canvas-caption">
          {layoutLoading ? <span className="mdp-status" role="status">{t('layout.loading')}</span> :
            layoutStatus ? <span className="mdp-status" role="status">{layoutStatus}</span> :
            <span className="mdp-layout-hint" title={layoutTitle(hovered)}>
              {hovered ? layoutTitle(hovered) : layout.length ? t('layout.hintSnap') : t('layout.hintManual')}
            </span>}
        </div>}
        {pendingMark && <AnnotationPopup key={pendingMark.id} mark={pendingMark} canvas={canvas} viewport={viewport}
          busy={adding} error={quoteError} t={t} onAdd={addAnnotation} onCancel={() => {
            setPendingMark(null)
            setActiveMark(null)
            setQuoteError('')
            canvas.current?.focus({ preventScroll: true })
          }} />}
      </div>
      {marking && <aside className="mdp-inspector" aria-label={t('inspector.aria')}>
        <header className="mdp-inspector-header">
          <h3>{t('inspector.title')}</h3>
          {!!marks.length && <span aria-label={t('inspector.countAria', { count: marks.length })}>{marks.length}</span>}
        </header>
        <div className="mdp-inspector-scroll">
          {marks.length ? <ol className="mdp-annotations">
            {marks.map(mark => <li className="mdp-annotation" data-selected={activeMark === mark.id} key={mark.id}>
              <div className="mdp-annotation-heading">
                <button type="button" className="mdp-marker" aria-label={t('inspector.selectAria', { id: mark.id })}
                  aria-pressed={activeMark === mark.id} onClick={() => setActiveMark(mark.id)}>{mark.id}</button>
                <span className="mdp-layout-hint" title={layoutTitle(mark.element)}>
                  {layoutTitle(mark.element, true) || t('inspector.manualLabel')}
                </span>
                <ToolButton label={t('inspector.removeAria', { id: mark.id })} icon={<TrashIcon size={14} />}
                  onClick={() => {
                    try { draftAnnotations.remove(sessionId, mark.attachmentId) }
                    catch (failure) { setError(failure.message) }
                  }} />
              </div>
              {mark.note && <p className="mdp-annotation-note" title={mark.note}>{mark.note}</p>}
            </li>)}
          </ol> : !pendingMark && <div className="mdp-inspector-empty">
            <EditIcon size={18} />
            <span>{t('inspector.empty')}</span>
          </div>}
        </div>
        <footer className="mdp-footer">
          {status && <p className="mdp-status" role="status">{status}</p>}
          <div className="mdp-footer-actions">
            <ToolButton label={t('inspector.exportPng')} icon={<DownloadIcon size={15} />} onClick={() => exportAnnotations('export')} />
            <ToolButton label={t('inspector.copyNotes')} icon={<CopyIcon size={15} />} onClick={() => exportAnnotations('copy')} />
          </div>
        </footer>
      </aside>}
    </div>
    {mode === 'control' && connected?.mode === 'scrcpy' && <form className="mdp-textbar" onSubmit={event => {
      event.preventDefault()
      if (!text) return
      operation.current?.queue?.push({ kind: 'text', text })
      setText('')
      canvas.current?.focus()
    }}>
      <Input className="mdp-text" aria-label={t('textbar.inputAria')} placeholder={t('textbar.placeholder')}
        value={text} onChange={event => setText(event.target.value)} maxLength={1000} />
      <Button size="sm" type="submit" disabled={!text}>{t('textbar.send')}</Button>
    </form>}
  </section>
}

export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(LOCALE_NS, { zh, en }))
  const t = ctx.locale.bind(LOCALE_NS)
  const draftAnnotations = createDraftAnnotations(ctx.conversation, t)
  const visited = new Set()
  const sidebar = ctx.sidebarRight

  function openPreview(event) {
    const target = sidebar.commandTarget(event.currentTarget)
    if (target) sidebar.openTabFromTarget(KIND, target)
  }

  function useOpenPreviewOnce(sessionId) {
    useEffect(() => {
      if (!sessionId || visited.has(sessionId)) return
      const frame = requestAnimationFrame(() => {
        if (sidebar.mounted.getSnapshot() !== sessionId || visited.has(sessionId)) return
        const target = sidebar.commandTarget(null)
        if (!target) return
        visited.add(sessionId)
        const active = sidebar.active()
        if (!active || (active.kind === 'guide' && active.id === target.tabId)) {
          sidebar.openTab(KIND, active ? { replaceTab: active.id } : {})
        }
      })
      return () => cancelAnimationFrame(frame)
    }, [sessionId])
  }

  function PreviewShortcut({ sessionId, t: translate = defaultT }) {
    useOpenPreviewOnce(sessionId)
    return <ToolButton label={translate('tab.title')} icon={<PreviewGlyph size={16} />} onClick={openPreview} />
  }

  function DeviceButton({ sessionId, t: translate = defaultT }) {
    useOpenPreviewOnce(sessionId)
    return <Button size="sm" className="mdp-composer-button" icon={<PreviewGlyph size={16} />}
      title={translate('shortcut.openTitle')} onClick={openPreview}>{translate('tab.title')}</Button>
  }

  function DraftSync({ sessionId, inputActions, useInput }) {
    const anchor = useRef(null)
    const input = useInput(state => state)
    const latest = useRef(null)
    latest.current = input

    useEffect(() => {
      const card = anchor.current?.closest('[data-composer-card]')
      if (!card) return
      const unbind = draftAnnotations.bind(sessionId, { card, actions: inputActions, input: () => latest.current })
      const observer = new MutationObserver(() => draftAnnotations.reconcile(sessionId))
      const editor = card.querySelector('[data-composer-input]')
      if (editor) observer.observe(editor, { childList: true, subtree: true })
      return () => { observer.disconnect(); unbind() }
    }, [sessionId, inputActions])

    useEffect(() => {
      draftAnnotations.reconcile(sessionId)
    }, [sessionId, input.draftRev, input.attachmentIds, input.phase])

    return <span ref={anchor} hidden />
  }
  ctx.effect(() => {
    const stylesheet = document.createElement('style')
    stylesheet.textContent = style
    document.head.append(stylesheet)
    return () => stylesheet.remove()
  })
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: PACKAGE, kind: KIND, keepMounted: true, title: () => t('tab.title'),
    guide: [{ id: 'open', order: 45, title: () => t('tab.title'), description: () => t('guide.description'),
      icon: props => <PreviewGlyph {...props} accent />,
    }],
  }))
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register(
    { name: 'sidebar.right.pane.tab', key: PACKAGE, locale: LOCALE_NS },
    props => <Panel {...props} ctx={ctx} draftAnnotations={draftAnnotations} />,
  )))
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register(
    { name: 'sidebar.right.pane.tab.title', key: PACKAGE }, function PreviewTitle({ useTabInfo }) {
      const { tab } = useTabInfo()
      return <><PreviewGlyph size={16} className="mdp-title-icon" />{tab.title}</>
    },
  )))
  ctx.effect(() => ctx.slots.inject('conversation.input.left', () => ctx.slots.register(
    { name: 'conversation.input.left', id: PACKAGE, locale: LOCALE_NS }, DeviceButton,
  )))
  ctx.effect(() => ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register(
    { name: 'conversation.input.overlay', id: PACKAGE }, DraftSync,
  )))
  ctx.effect(() => ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register(
    { name: 'conversation.session.header.utilities', id: PACKAGE, locale: LOCALE_NS }, PreviewShortcut,
  )))
}
