import React, { useState } from 'react'
import { Button, StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import { CloseIcon } from './icons.jsx'
import { defaultT, displayDeviceName, localizeMessage } from './locales.js'

const LINKS = {
  adb: 'https://developer.android.com/tools/releases/platform-tools',
  scrcpy: 'https://github.com/Genymobile/scrcpy/releases/tag/v5.0.1',
  drivers: 'https://developer.android.com/studio/run/oem-usb',
  ios: 'https://doronz88.github.io/pymobiledevice3/latest/',
  goIos: 'https://github.com/danielpaulus/go-ios/releases',
  ffmpeg: 'https://ffmpeg.org/download.html',
}

const actionProgress = {
  android: 'setup.installingAndroid',
  ios: 'setup.installingIos',
  goIos: 'setup.installingGoIos',
  ffmpeg: 'setup.installingFfmpeg',
  mount: 'setup.preparingIphone',
  androidDrivers: 'setup.openingPage',
  appleDevices: 'setup.openingPage',
}

function Guide({ name, children }) {
  return <a href={LINKS[name]} target="_blank" rel="noreferrer">{children}</a>
}

function Requirement({ name, status, action, t }) {
  const ready = status === 'managed' || status === 'existing'
  return <li><span>{name}</span><span className="mdp-setup-state">
    <StateDot size={6} state={ready ? 'done' : status === 'optional' ? 'idle' : 'warning'} />
    {t('setup.status.' + status)}
    {action}
  </span></li>
}

export function SetupPanel({ report, checking, running, error, notice, onCheck, onAction, onClose,
  initialTab, androidReady, phones, selectedId, t = defaultT }) {
  const [kind, setKind] = useState(initialTab)
  const [phoneChoice, setPhoneChoice] = useState('')
  const android = kind === 'android'
  const windows = report?.platform === 'win32'
  const job = running || report?.installing
  const busy = checking || !!job
  const phone = phones.find(entry => entry.id === phoneChoice) ||
    phones.find(entry => entry.id === selectedId) || (phones.length === 1 ? phones[0] : undefined)

  function installOption(action, available, status) {
    if (available) return <Button size="sm" disabled={busy} onClick={() => onAction(action)}>
      {t(action === 'goIos' ? 'setup.installGoIos' : 'setup.installFfmpeg')}
    </Button>
    if (status === 'optional' || status === 'outdated') return <Guide name={action}>{t('setup.download')}</Guide>
  }

  return <section className="mdp-setup" aria-label={t('setup.title')}>
    <div className="mdp-setup-header">
      <h3>{t('setup.title')}</h3>
      <Button size="sm" variant="ghost" disabled={busy} onClick={onCheck}>{t('setup.recheck')}</Button>
      <Button size="sm" className="mdp-icon-button" aria-label={t('setup.close')}
        icon={<CloseIcon size={14} />} onClick={onClose} />
    </div>
    <div className="mdp-setup-tabs" role="group" aria-label={t('setup.platformAria')}>
      <Button size="sm" aria-pressed={android} onClick={() => setKind('android')}>Android</Button>
      <Button size="sm" aria-pressed={!android} onClick={() => setKind('ios')}>iPhone</Button>
    </div>
    {job && <p className="mdp-setup-progress" role="status"><StateDot state="ongoing" size={12} />
      {t(actionProgress[job] || 'setup.checking')}
    </p>}
    {error && <p className="mdp-setup-error" role="alert">{localizeMessage(error, t)}</p>}
    {notice && !android && <p className="mdp-setup-progress" role="status"><StateDot state="done" size={8} />{notice}</p>}
    {!report ? !error && <p className="mdp-status" role="status">{t('setup.checking')}</p> : android ? <>
      <ul className="mdp-setup-checks">
        <Requirement name="Android SDK Platform-Tools" status={report.android.adb} t={t}
          action={!report.android.canInstall && report.android.adb === 'missing' ? <Guide name="adb">{t('setup.download')}</Guide> : null} />
        <Requirement name={t('setup.scrcpyServer')} status={report.android.scrcpy} t={t}
          action={!report.android.canInstall && report.android.scrcpy === 'missing' ? <Guide name="scrcpy">{t('setup.download')}</Guide> : null} />
      </ul>
      <div className="mdp-setup-actions">
        {report.android.canInstall && <Button size="sm" variant="primary" disabled={busy} onClick={() => onAction('android')}>
          {t('setup.installAndroid')}
        </Button>}
        {windows && !androidReady && <Button size="sm" disabled={busy} onClick={() => onAction('androidDrivers')}>
          {t('setup.openDrivers')}
        </Button>}
      </div>
      {!androidReady && <p className="mdp-status">{t('setup.androidUsb')}</p>}
      {windows && !androidReady && <Guide name="drivers">{t('setup.oemDrivers')}</Guide>}
    </> : <>
      <ul className="mdp-setup-checks">
        <Requirement name={t('setup.iosTools')} status={report.ios.tool} t={t}
          action={!report.ios.canInstall && report.ios.tool !== 'managed' && report.ios.tool !== 'existing'
            ? <Guide name="ios">{t('setup.download')}</Guide> : null} />
      </ul>
      <div className="mdp-setup-actions">
        {report.ios.canInstall && <Button size="sm" variant="primary" disabled={busy} onClick={() => onAction('ios')}>
          {t('setup.installIos')}
        </Button>}
        {report.ios.canMount && <>
          {phones.length > 1 && <select aria-label={t('setup.chooseIphone')} value={phone?.id || ''}
            disabled={busy} onChange={event => setPhoneChoice(event.target.value)}>
            <option value="" disabled>{t('setup.chooseIphone')}</option>
            {phones.map(entry => <option value={entry.id} key={entry.id}>
              {displayDeviceName(entry, t)} · {entry.serial.slice(-6)}
            </option>)}
          </select>}
          <Button size="sm" variant="primary" disabled={busy || !phone} onClick={() => onAction('mount', phone.id)}>
            {t('setup.prepareIphone')}
          </Button>
        </>}
        {windows && phones.length === 0 && <Button size="sm" disabled={busy} onClick={() => onAction('appleDevices')}>
          {t('setup.openAppleDevices')}
        </Button>}
      </div>
      {!notice && <p className="mdp-status">{t(phones.length ? 'setup.iosDeveloperMode' : 'setup.iosUsb')}</p>}
      <ul className="mdp-setup-checks">
        <Requirement name={t('setup.goIos')} status={report.ios.goIos} t={t}
          action={installOption('goIos', report.ios.canInstallGoIos, report.ios.goIos)} />
        <Requirement name={t('setup.ffmpeg')} status={report.ios.ffmpeg} t={t}
          action={installOption('ffmpeg', report.ios.canInstallFfmpeg, report.ios.ffmpeg)} />
      </ul>
    </>}
  </section>
}
