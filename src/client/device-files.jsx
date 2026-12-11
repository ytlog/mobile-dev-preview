import React, { useEffect, useState } from 'react'
import {
  Button, IconBrowseOutlineRegular, IconChevronLeftOutlineRegular, IconCloseOutlineRegular, IconDownloadOutlineRegular,
  IconFolderOpenOutlineRegular, IconRefreshOutlineRegular, StateDot,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { downloadBlob } from './capture.js'
import { defaultT, displayFileRoot, localizeMessage } from './locales.js'

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KiB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MiB'
}

export function DeviceFiles({ session, load, request, onClose, t = defaultT }) {
  const [path, setPath] = useState([])
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [transfer, setTransfer] = useState(null)
  const [notice, setNotice] = useState('')
  const endpoint = '/sessions/' + session.id
  const busy = (!result && !error) || !!transfer

  useEffect(() => {
    const abort = new AbortController()
    load(endpoint + '/files', { path }, { signal: abort.signal }).then(listing => {
      if (!abort.signal.aborted) setResult(listing)
    }, failure => {
      if (!abort.signal.aborted) setError(failure.message)
    })
    return () => abort.abort()
  }, [endpoint, load, path, reload])

  useEffect(() => () => transfer?.abort.abort(), [transfer])

  function navigate(next) {
    setResult(null)
    setError('')
    setNotice('')
    if (next) setPath(next)
    else setReload(value => value + 1)
  }

  async function download(entry) {
    if (busy) return
    const abort = new AbortController()
    setTransfer({ abort, name: entry.name })
    setError('')
    setNotice('')
    try {
      const response = await request(endpoint + '/download', {
        method: 'POST', body: JSON.stringify({ path: [...path, entry.name] }), signal: abort.signal,
      })
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.error || t('files.downloadFailed'))
      }
      const file = await response.blob()
      if (abort.signal.aborted) return
      downloadBlob(file, entry.name)
      setNotice(entry.name)
    } catch (failure) {
      if (!abort.signal.aborted) setError(failure.message)
    } finally {
      if (!abort.signal.aborted) setTransfer(null)
    }
  }

  const heading = [displayFileRoot(session.files.root, t), ...path].join(' / ')
  return <section className="mdp-files" aria-label={t('files.aria')}>
    <header className="mdp-files-header">
      {path.length > 0 && <Button size="sm" className="mdp-icon-button" aria-label={t('files.up')}
        disabled={busy} icon={<IconChevronLeftOutlineRegular size={15} />} onClick={() => navigate(path.slice(0, -1))} />}
      <h3 title={heading}>{heading}</h3>
      <Button size="sm" className="mdp-icon-button" aria-label={t('files.refresh')} disabled={busy}
        icon={<IconRefreshOutlineRegular size={15} />} onClick={() => navigate()} />
      <Button size="sm" className="mdp-icon-button" aria-label={t('files.close')}
        icon={<IconCloseOutlineRegular size={15} />} onClick={onClose} />
    </header>
    {error && <p className="mdp-files-message" role="alert">{localizeMessage(error, t)}</p>}
    {busy && <p className="mdp-files-message" role="status">
      <StateDot state="ongoing" size={12} />{transfer ? t('files.downloading', { name: transfer.name }) : t('files.loading')}
    </p>}
    {notice && <p className="mdp-files-message" role="status">{t('files.downloaded', { name: notice })}</p>}
    {result && (result.entries.length ? <ul className="mdp-file-list" aria-label={t('files.listAria')}>
      {result.entries.map(entry => <li key={entry.name}>
        {entry.kind === 'folder' ? <Button size="sm" className="mdp-file-label" disabled={busy}
          onClick={() => navigate([...path, entry.name])}>
          <IconFolderOpenOutlineRegular size={15} />
          <span className="mdp-file-name" title={entry.name}>{entry.name}</span>
        </Button> : <>
          <span className="mdp-file-label">
            <IconBrowseOutlineRegular size={15} />
            <span className="mdp-file-name" title={entry.name}>{entry.name}</span>
          </span>
          <span className="mdp-file-size">{formatSize(entry.bytes)}</span>
          <Button size="sm" className="mdp-icon-button" aria-label={t('files.downloadAria', { name: entry.name })}
            disabled={busy || entry.bytes > session.files.maxBytes}
            title={entry.bytes > session.files.maxBytes ? t('files.tooLargeTitle', { limit: formatSize(session.files.maxBytes) }) : t('files.downloadTitle')}
            icon={<IconDownloadOutlineRegular size={15} />} onClick={() => download(entry)} />
        </>}
      </li>)}
    </ul> : <p className="mdp-files-message">{t('files.empty')}</p>)}
    {result?.truncated && <p className="mdp-files-message">{t('files.truncated', { count: result.entries.length })}</p>}
  </section>
}
