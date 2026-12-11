import React, { useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { CloseIcon } from './icons.jsx'
import { notePosition } from './geometry.js'
import { layoutTitle } from './layout.js'

import { defaultT } from './locales.js'

export function AnnotationPopup({ mark, canvas, viewport, busy, error, onCancel, onAdd, t = defaultT }) {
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
  return <form ref={popup} className="mdp-note-popup" aria-label={t('popup.aria', { id: mark.id })}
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
      <strong title={layoutTitle(mark.element)}>{layoutTitle(mark.element, true) || t('popup.defaultTitle')}</strong>
      <Button size="sm" className="mdp-icon-button" aria-label={t('popup.cancel')}
        disabled={busy} icon={<CloseIcon size={14} />} onClick={onCancel} />
    </div>
    <textarea ref={input} className="mdp-note-popup-input" aria-label={t('popup.noteAria')}
      placeholder={t('popup.placeholder')} maxLength={1000} rows={2} value={note} readOnly={busy}
      onChange={event => setNote(event.target.value)} />
    <div className="mdp-note-popup-footer">
      <Button type="submit" size="sm" variant="primary"
        disabled={busy}>{busy ? t('popup.adding') : t('popup.addToDraft')}</Button>
    </div>
    {error && <div className="mdp-note-popup-error" role="alert">{error}</div>}
  </form>
}
