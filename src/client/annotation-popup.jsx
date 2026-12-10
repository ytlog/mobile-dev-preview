import React, { useLayoutEffect, useRef, useState } from 'react'
import { Button, IconCloseOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { notePosition } from './geometry.js'
import { layoutTitle } from './layout.js'

export function AnnotationPopup({ mark, canvas, viewport, busy, error, onCancel, onAdd }) {
  const [note, setNote] = useState('')
  const input = useRef(null)
  const popup = useRef(null)

  useLayoutEffect(() => {
    const form = popup.current
    const frame = canvas.current
    const owner = viewport.current
    if (!form || !frame || !owner) return

    function place() {
      const position = notePosition(frame.getBoundingClientRect(), owner.getBoundingClientRect(),
        mark, { width: form.offsetWidth, height: form.offsetHeight })
      form.style.left = position.left + 'px'
      form.style.top = position.top + 'px'
    }

    place()
    input.current.focus({ preventScroll: true })
    const observer = new ResizeObserver(place)
    for (const element of [form, frame, owner]) observer.observe(element)
    return () => observer.disconnect()
  }, [mark.id, canvas, viewport])

  const submit = () => { if (!busy) onAdd(note.trim()) }
  return <form ref={popup} className="mdp-note-popup" aria-label={'标注 ' + mark.id + ' 备注'}
    onSubmit={event => { event.preventDefault(); submit() }}
    onKeyDown={event => {
      if (event.nativeEvent.isComposing) return
      if (event.key === 'Escape' && !busy) {
        event.preventDefault()
        event.stopPropagation()
        onCancel()
      } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        event.stopPropagation()
        submit()
      }
    }}>
    <div className="mdp-note-popup-header">
      <span className="mdp-marker" aria-hidden="true">{mark.id}</span>
      <strong title={layoutTitle(mark.element)}>{layoutTitle(mark.element, true) || '屏幕标注'}</strong>
      <Button size="sm" className="mdp-icon-button" aria-label="取消标注"
        disabled={busy} icon={<IconCloseOutlineRegular size={14} />} onClick={onCancel} />
    </div>
    <textarea ref={input} className="mdp-note-popup-input" aria-label="标注备注"
      placeholder="添加备注（可选）" maxLength={1000} rows={2} value={note} readOnly={busy}
      onChange={event => setNote(event.target.value)} />
    <div className="mdp-note-popup-footer">
      <Button type="submit" size="sm" variant="primary"
        disabled={busy}>{busy ? '正在加入…' : '加入草稿'}</Button>
    </div>
    {error && <div className="mdp-note-popup-error" role="alert">{error}</div>}
  </form>
}
