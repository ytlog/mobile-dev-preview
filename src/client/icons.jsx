import React from 'react'

function Icon({ size = 16, className, children }) {
  return <svg aria-hidden="true" focusable="false" className={className} width={size} height={size}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
}

export function ChevronDownIcon(props) {
  return <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>
}

export function ChevronLeftIcon(props) {
  return <Icon {...props}><path d="m15 6-6 6 6 6" /></Icon>
}

export function CloseIcon(props) {
  return <Icon {...props}><path d="m6 6 12 12M18 6 6 18" /></Icon>
}

export function CopyIcon(props) {
  return <Icon {...props}>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </Icon>
}

export function CursorIcon(props) {
  return <Icon {...props}><path d="m5 3 14 10-6 1-3 5L5 3Z" /></Icon>
}

export function DownloadIcon(props) {
  return <Icon {...props}><path d="M12 3v12m-4-4 4 4 4-4M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></Icon>
}

export function EditIcon(props) {
  return <Icon {...props}>
    <path d="M5 15 15.8 4.2a2.8 2.8 0 0 1 4 4L9 19l-5 1 1-5Zm9-9 4 4" />
  </Icon>
}

export function EllipsisIcon(props) {
  return <Icon {...props}>
    <path d="M5 12h.1m6.9 0h.1m6.9 0h.1" strokeWidth="2.8" />
  </Icon>
}

export function FileIcon(props) {
  return <Icon {...props}>
    <path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 0v5h5M8.5 12.5h7m-7 4h5" />
  </Icon>
}

export function FolderOpenIcon(props) {
  return <Icon {...props}>
    <path d="M3 18V6a2 2 0 0 1 2-2h4l2.5 3H18a2 2 0 0 1 2 2v1M3.2 17.8l2.4-6.4A2 2 0 0 1 7.5 10h12.4a1.5 1.5 0 0 1 1.4 2l-2 5.6a2 2 0 0 1-1.9 1.4h-13a1.3 1.3 0 0 1-1.2-1.2Z" />
  </Icon>
}

export function LayersIcon(props) {
  return <Icon {...props}><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" /></Icon>
}

export function RefreshIcon(props) {
  return <Icon {...props}>
    <path d="M20 4v5h-5m5 0A8 8 0 0 0 5.1 7.5M4 20v-5h5m-5 0a8 8 0 0 0 14.9 1.5" />
  </Icon>
}

export function ScreenshotIcon(props) {
  return <Icon {...props}>
    <path d="M8 4H6a2 2 0 0 0-2 2v2m12-4h2a2 2 0 0 1 2 2v2M4 16v2a2 2 0 0 0 2 2h2m12-4v2a2 2 0 0 1-2 2h-2" />
    <rect x="8" y="8.5" width="8" height="7" rx="1" />
  </Icon>
}

export function SettingsIcon(props) {
  return <Icon {...props}>
    <path d="m10 3-.6 2.5-2 .9-2.3-.9-2 3.5L5 10.7v2.6l-1.9 1.7 2 3.5 2.3-.9 2 .9.6 2.5h4l.6-2.5 2-.9 2.3.9 2-3.5-1.9-1.7v-2.6l1.9-1.7-2-3.5-2.3.9-2-.9L14 3h-4Z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
}

export function StopIcon(props) {
  return <Icon {...props}><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none" /></Icon>
}

export function TrashIcon(props) {
  return <Icon {...props}>
    <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12m-8 4v5m4-5v5" />
  </Icon>
}

export function WarningIcon(props) {
  return <Icon {...props}>
    <path d="m10.4 4.5-7.7 13A1.7 1.7 0 0 0 4.2 20h15.6a1.7 1.7 0 0 0 1.5-2.5l-7.7-13a1.8 1.8 0 0 0-3.2 0ZM12 9v4m0 3h.01" />
  </Icon>
}
