import React, { useState } from 'react'
import { Button, StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import { CloseIcon } from './icons.jsx'
import { defaultT, localizeMessage } from './locales.js'

const LINKS = {
  adb: 'https://developer.android.com/tools/releases/platform-tools',
  scrcpy: 'https://github.com/Genymobile/scrcpy/releases/tag/v5.0.1',
  android: 'https://developer.android.com/studio/run/device',
  drivers: 'https://developer.android.com/studio/run/oem-usb',
  python: 'https://www.python.org/downloads/',
  ios: 'https://github.com/doronz88/pymobiledevice3/blob/master/docs/installation.md',
  itunes: 'https://www.apple.com/itunes/download/win64',
  goIos: 'https://github.com/danielpaulus/go-ios/releases',
  ffmpeg: 'https://ffmpeg.org/download.html',
}

function Guide({ name, children }) {
  return <a href={LINKS[name]} target="_blank" rel="noreferrer">{children}</a>
}

function Requirement({ name, status, t }) {
  const ready = status === 'managed' || status === 'existing'
  return <li><span>{name}</span><span className="mdp-setup-state">
    <StateDot size={6} state={ready ? 'done' : status === 'optional' ? 'idle' : 'warning'} />
    {t('setup.status.' + status)}
  </span></li>
}

export function SetupPanel({ report, checking, installing, error, onCheck, onInstall, onClose, initialTab, t = defaultT }) {
  const [kind, setKind] = useState(initialTab)
  const [copyState, setCopyState] = useState('')
  const android = kind === 'android'
  const windows = report?.platform === 'win32'
  const available = report?.[kind]
  const job = installing || report?.installing
  const title = job ? (job === 'android' ? t('setup.installingAndroid') : t('setup.installingIos')) : ''
  async function copyMount() {
    try {
      await navigator.clipboard.writeText(report.ios.mount)
      setCopyState('copied')
    } catch {
      setCopyState('fallback')
    }
  }

  return <section className="mdp-setup" aria-label={t('setup.title')}>
    <div className="mdp-setup-header">
      <h3>{t('setup.title')}</h3>
      <Button size="sm" variant="ghost" disabled={checking || !!job} onClick={onCheck}>{t('setup.recheck')}</Button>
      <Button size="sm" className="mdp-icon-button" aria-label={t('setup.close')}
        icon={<CloseIcon size={14} />} onClick={onClose} />
    </div>
    <div className="mdp-setup-tabs" role="group" aria-label={t('setup.platformAria')}>
      <Button size="sm" aria-pressed={android} onClick={() => setKind('android')}>Android</Button>
      <Button size="sm" aria-pressed={!android} onClick={() => setKind('ios')}>iPhone</Button>
    </div>
    {job && <p className="mdp-setup-progress" role="status"><StateDot state="ongoing" size={12} />{title}</p>}
    {error && <p className="mdp-setup-error" role="alert">{localizeMessage(error, t)}</p>}
    {!available ? !error && <p className="mdp-status" role="status">{t('setup.checking')}</p> : <>
      <ul className="mdp-setup-checks">
        {android ? <>
          <Requirement name="Android SDK Platform-Tools" status={report.android.adb} t={t} />
          <Requirement name={t('setup.scrcpyServer')} status={report.android.scrcpy} t={t} />
        </> : <>
          <Requirement name={'pymobiledevice3' + (report.ios.version ? ' ' + report.ios.version : '')} status={report.ios.tool} t={t} />
          <Requirement name={t('setup.goIos')} status={report.ios.goIos ? 'existing' : 'optional'} t={t} />
          <Requirement name={t('setup.ffmpeg')} status={report.ios.ffmpeg ? 'existing' : 'optional'} t={t} />
        </>}
      </ul>
      {available.canInstall && <div className="mdp-setup-install">
        <Button size="sm" variant="primary" disabled={!!job || checking} onClick={() => onInstall(kind)}>
          {android ? t('setup.installAndroid') : t('setup.installIos')}
        </Button>
        <span className="mdp-status">{t('setup.installHint')}</span>
      </div>}
      {android ? <>
        <p>{t('setup.androidUsbBefore')}<strong>{t('setup.androidUsbBold')}</strong>{t('setup.androidUsbAfter')}</p>
        {windows && <p>{t('setup.androidWinBefore')}<Guide name="drivers">{t('setup.androidWinLink')}</Guide>{t('setup.androidWinAfter')}</p>}
        <details open={!!error || !available.canInstall && (report.android.adb === 'missing' || report.android.scrcpy === 'missing') || undefined}>
          <summary>{t('setup.androidManualSummary')}</summary>
          <ol>
            <li>{t('setup.androidManual1Before')}<Guide name="adb">{t('setup.androidManual1Link')}</Guide>{t('setup.androidManual1Mid')}<code>DSH_MOBILE_ADB</code>{t('setup.androidManual1After')}</li>
            <li>{t('setup.androidManual2Before')}<Guide name="scrcpy">{t('setup.androidManual2Link')}</Guide>{t('setup.androidManual2Mid')}<code>DSH_MOBILE_SCRCPY_SERVER</code>{t('setup.androidManual2After')}</li>
            <li>{t('setup.androidManual3Before')}<Guide name="android">{t('setup.androidManual3Link')}</Guide>{t('setup.androidManual3After')}</li>
          </ol>
        </details>
      </> : <>
        <p>{t('setup.iosUsb')}</p>
        {windows && <p>{t('setup.iosWinBefore')}<Guide name="itunes">{t('setup.iosWinLink')}</Guide>{t('setup.iosWinAfter')}</p>}
        {report.ios.mount && <div className="mdp-setup-command">
          <span>{t('setup.iosMountLabel')}</span>
          <code>{report.ios.mount}</code>
          <div>
            <Button size="sm" variant="outline" onClick={() => void copyMount()}>{t('setup.copyCommand')}</Button>
            {copyState && <span className="mdp-status" role="status">
              {copyState === 'copied' ? t('setup.copiedCommand') : t('setup.copyCommandFallback')}
            </span>}
          </div>
        </div>}
        <details open={!!error || !available.canInstall && ['missing', 'outdated'].includes(report.ios.tool) || undefined}>
          <summary>{t('setup.iosManualSummary')}</summary>
          <ol>
            {report.ios.configured && <li>{t('setup.iosManualConfiguredBefore')}<code>DSH_MOBILE_PMD3</code>{t('setup.iosManualConfiguredAfter')}</li>}
            <li>{t('setup.iosManual1Before')}<Guide name="python">{t('setup.iosManual1Link1')}</Guide>{t('setup.iosManual1Mid1')}<Guide name="ios">{t('setup.iosManual1Link2')}</Guide>{t('setup.iosManual1Mid2')}<code>DSH_MOBILE_PMD3</code>{t('setup.iosManual1After')}</li>
            <li>{t('setup.iosManual2Before')}<Guide name="goIos">{t('setup.iosManual2Link1')}</Guide>{t('setup.iosManual2Mid1')}<code>DSH_MOBILE_GO_IOS</code>{t('setup.iosManual2Mid2')}<Guide name="ffmpeg">{t('setup.iosManual2Link2')}</Guide>{t('setup.iosManual2Mid3')}<code>DSH_MOBILE_FFMPEG</code>{t('setup.iosManual2After')}</li>
            <li>{t('setup.iosManual3')}</li>
          </ol>
        </details>
      </>}
    </>}
  </section>
}
