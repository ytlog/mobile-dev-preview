import React, { useState } from 'react'
import { Button, IconCloseOutlineRegular, StateDot } from '@deepseek-ai/dsh-client-ui-primitives'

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

const statusLabel = {
  managed: '已配置',
  existing: '使用现有工具',
  outdated: '需要更新',
  missing: '未检测到',
  optional: '按需安装',
}

function Guide({ name, children }) {
  return <a href={LINKS[name]} target="_blank" rel="noreferrer">{children}</a>
}

function Requirement({ name, status }) {
  const ready = status === 'managed' || status === 'existing'
  return <li><span>{name}</span><span className="mdp-setup-state">
    <StateDot size={6} state={ready ? 'done' : status === 'optional' ? 'idle' : 'warning'} />
    {statusLabel[status]}
  </span></li>
}

export function SetupPanel({ report, checking, installing, error, onCheck, onInstall, onClose, initialTab }) {
  const [kind, setKind] = useState(initialTab)
  const [copyMessage, setCopyMessage] = useState('')
  const android = kind === 'android'
  const windows = report?.platform === 'win32'
  const available = report?.[kind]
  const job = installing || report?.installing
  const title = job ? (job === 'android' ? '正在配置 Android 工具…' : '正在配置 iPhone 工具…') : ''
  async function copyMount() {
    try {
      await navigator.clipboard.writeText(report.ios.mount)
      setCopyMessage('已复制命令')
    } catch {
      setCopyMessage('可以选中命令并手动复制。')
    }
  }

  return <section className="mdp-setup" aria-label="环境配置">
    <div className="mdp-setup-header">
      <h3>环境配置</h3>
      <Button size="sm" variant="ghost" disabled={checking || !!job} onClick={onCheck}>重新检查</Button>
      <Button size="sm" className="mdp-icon-button" aria-label="关闭环境配置"
        icon={<IconCloseOutlineRegular size={14} />} onClick={onClose} />
    </div>
    <div className="mdp-setup-tabs" role="group" aria-label="设备平台">
      <Button size="sm" aria-pressed={android} onClick={() => setKind('android')}>Android</Button>
      <Button size="sm" aria-pressed={!android} onClick={() => setKind('ios')}>iPhone</Button>
    </div>
    {job && <p className="mdp-setup-progress" role="status"><StateDot state="ongoing" size={12} />{title}</p>}
    {error && <p className="mdp-setup-error" role="alert">{error}</p>}
    {!available ? !error && <p className="mdp-status" role="status">正在检查环境…</p> : <>
      <ul className="mdp-setup-checks">
        {android ? <>
          <Requirement name="Android SDK Platform-Tools" status={report.android.adb} />
          <Requirement name="scrcpy 5.0.1 服务端" status={report.android.scrcpy} />
        </> : <>
          <Requirement name={'pymobiledevice3' + (report.ios.version ? ' ' + report.ios.version : '')} status={report.ios.tool} />
          <Requirement name="go-ios 截图" status={report.ios.goIos ? 'existing' : 'optional'} />
          <Requirement name="FFmpeg 视频兼容" status={report.ios.ffmpeg ? 'existing' : 'optional'} />
        </>}
      </ul>
      {available.canInstall && <div className="mdp-setup-install">
        <Button size="sm" variant="primary" disabled={!!job || checking} onClick={() => onInstall(kind)}>
          {android ? '安装缺失的 Android 工具' : '安装 iPhone 工具'}
        </Button>
        <span className="mdp-status">安装在当前用户的 Harness 数据目录。</span>
      </div>}
      {android ? <>
        <p>用 USB 连接并解锁手机，在开发者选项打开 <strong>USB 调试</strong>，然后在手机上确认授权。</p>
        {windows && <p>Windows 识别不到设备时，安装手机厂商的 <Guide name="drivers">USB 驱动</Guide>。</p>}
        <details open={!!error || !available.canInstall && (report.android.adb === 'missing' || report.android.scrcpy === 'missing') || undefined}>
          <summary>手动配置 Android 工具</summary>
          <ol>
            <li>在 Android Studio 的 SDK Manager 安装 <Guide name="adb">SDK Platform-Tools</Guide>，或下载解包后设置 <code>DSH_MOBILE_ADB</code> 为 adb 的绝对路径。</li>
            <li>下载 <Guide name="scrcpy">scrcpy 5.0.1</Guide> 的服务端文件，将绝对路径设为 <code>DSH_MOBILE_SCRCPY_SERVER</code>。</li>
            <li>重启 Harness 后重新检查。手机授权步骤见 <Guide name="android">Android 官方指南</Guide>。</li>
          </ol>
        </details>
      </> : <>
        <p>连接并解锁 iPhone，选择「信任此电脑」，在「设置 → 隐私与安全性 → 开发者模式」启用开发者模式。</p>
        {windows && <p>Windows 先安装 Apple 的 <Guide name="itunes">iTunes 及设备服务</Guide>，再重新连接 iPhone。</p>}
        {report.ios.mount && <div className="mdp-setup-command">
          <span>在终端运行以下命令挂载开发者镜像</span>
          <code>{report.ios.mount}</code>
          <div>
            <Button size="sm" variant="outline" onClick={() => void copyMount()}>复制命令</Button>
            {copyMessage && <span className="mdp-status" role="status">{copyMessage}</span>}
          </div>
        </div>}
        <details open={!!error || !available.canInstall && ['missing', 'outdated'].includes(report.ios.tool) || undefined}>
          <summary>手动配置 iPhone 工具</summary>
          <ol>
            {report.ios.configured && <li>更新 <code>DSH_MOBILE_PMD3</code> 指向的版本，或清除此设置，让插件自动选择。</li>}
            <li>请先安装 <Guide name="python">Python 3.12</Guide>，然后在这里点击安装。也可参考 <Guide name="ios">pymobiledevice3 指南</Guide>手动安装，将 CLI 路径设为 <code>DSH_MOBILE_PMD3</code>。</li>
            <li>旧版 iPhone 可手动安装 <Guide name="goIos">go-ios</Guide> 并设置 <code>DSH_MOBILE_GO_IOS</code>。需要 H.264 兼容时安装 <Guide name="ffmpeg">支持 libx264 的 FFmpeg</Guide> 并设置 <code>DSH_MOBILE_FFMPEG</code>。</li>
            <li>改动环境变量后，重启 Harness 再重新检查。</li>
          </ol>
        </details>
      </>}
    </>}
  </section>
}
