import React from 'react'

export function PreviewGlyph({ size = 16, accent = false, className }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width={size} height={size}
    className={className} data-mobile-preview-glyph="" data-accent={accent ? '' : undefined}
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 6.6v-1A2.6 2.6 0 0 0 14.4 3H7.2a2.6 2.6 0 0 0-2.6 2.6v12.8A2.6 2.6 0 0 0 7.2 21h7.2a2.6 2.6 0 0 0 2.6-2.6v-.9" />
    <path d="M9 17.9h3.3" />
    <path d="M15 8.7h4.4a2.2 2.2 0 0 1 2.2 2.2v2.2a2.2 2.2 0 0 1-2.2 2.2h-2.8l-2.6 1.6.4-1.8a2.2 2.2 0 0 1-1.6-2.1v-2.1A2.2 2.2 0 0 1 15 8.7Z"
      fill="currentColor" fillOpacity=".15" />
    <path d="M16 12h2.4" />
  </svg>
}
