export const style = `
[data-mobile-preview-glyph][data-accent] { color: light-dark(#087e70, #69d8c2); }

.mdp-panel {
  --mdp-base: var(--dsw-alias-bg-base);
  --mdp-layer: var(--dsw-alias-bg-layer-1);
  --mdp-line: var(--dsw-alias-border-l2);
  --mdp-muted: var(--dsw-alias-label-tertiary);
  --mdp-accent: var(--dsw-alias-state-business-primary);
  --mdp-tint: color-mix(in srgb, var(--mdp-accent) 10%, var(--mdp-base));
  --mdp-stage: color-mix(in srgb, var(--dsw-alias-bg-module-platform) 74%, var(--mdp-base));
  --mdp-inset: 12px;

  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--mdp-base);
  font: var(--dsw-font-xxs-12);
  container: mdp-panel / inline-size;
}

.mdp-panel *, .mdp-panel { box-sizing: border-box; }

.mdp-setup {
  display: grid;
  flex: none;
  gap: 8px;
  max-height: min(54vh, 390px);
  margin: 0 var(--mdp-inset) 8px;
  padding: 9px 10px;
  overflow: auto;
  background: var(--mdp-layer);
  border: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
  border-radius: var(--dsw-radius-md);
}

.mdp-setup-header, .mdp-setup-tabs, .mdp-setup-progress, .mdp-setup-command > div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.mdp-setup-header h3 { flex: 1 0 auto; margin: 0; font: var(--dsw-font-xs-13); font-weight: 600; }
.mdp-setup-tabs button[aria-pressed=true] { color: var(--mdp-accent); background: var(--mdp-tint); }
.mdp-setup-checks { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
.mdp-setup-checks li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 3px 8px; }
.mdp-setup-state { display: inline-flex; align-items: center; gap: 5px; color: var(--mdp-muted); }
.mdp-setup-install, .mdp-setup-command { display: grid; justify-items: start; gap: 5px; min-width: 0; }
.mdp-setup p { margin: 0; }
.mdp-setup-error { color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }
.mdp-setup-command code { max-width: 100%; padding: 5px; background: var(--mdp-stage); overflow-wrap: anywhere; }
.mdp-setup summary { cursor: pointer; color: var(--dsw-alias-label-secondary); }
.mdp-setup details ol { margin: 5px 0 0; padding-inline-start: 19px; }
.mdp-setup details li + li { margin-block-start: 3px; }
.mdp-setup a { color: var(--mdp-accent); text-decoration: underline; text-underline-offset: 2px; }

.mdp-toolbar, .mdp-actionbar, .mdp-textbar {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: center;
  min-width: 0;
}

.mdp-toolbar {
  padding: 7px var(--mdp-inset);
}

.mdp-toolbar .mdp-disconnect { color: var(--dsw-alias-label-secondary); }

.mdp-device-picker {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
}

.mdp-panel .mdp-device-trigger {
  --dsh-button-outline-color: var(--dsw-alias-border-l4);
  width: 100%;
  height: 34px;
  min-width: 0;
  justify-content: start;
  gap: 6px;
  padding-inline: 12px;
  background: var(--dsw-alias-bg-layer-3);
  font: var(--dsw-font-xs-13);
  text-align: start;
}

.mdp-device-trigger[aria-expanded=true]:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
}

.mdp-panel .mdp-device-trigger:disabled { opacity: 1; cursor: default; }
.mdp-device-trigger:disabled .mdp-device-chevron { visibility: hidden; }
.mdp-device-icon, .mdp-device-chevron { flex: none; color: var(--dsw-alias-menu-icon); }
.mdp-title-icon { flex: none; color: var(--mdp-muted); }

.mdp-device-menu[role=menu] {
  width: min(anchor-size(width), calc(100vw - 24px));
  max-width: calc(100vw - 24px);
}

.mdp-device-line {
  container: mdp-device-line / inline-size;
  display: flex;
  flex: 1 1 auto;
  gap: 6px;
  min-width: 0;
  align-items: center;
}

.mdp-device-name, .mdp-device-detail, .mdp-layout-hint {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mdp-device-detail, .mdp-device-state {
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxxs-11);
}

.mdp-device-detail { max-width: 48%; }

@container mdp-device-line (max-width: 180px) {
  .mdp-device-detail[data-has-tail=true] { flex: none; max-width: none; }
  .mdp-device-detail[data-has-tail=true] > :is(.mdp-device-system, .mdp-device-tail-label) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}

.mdp-device-state {
  display: flex;
  flex: none;
  gap: 4px;
  align-items: center;
  margin-inline-start: auto;
  white-space: nowrap;
}

button.mdp-icon-button {
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--dsw-alias-label-secondary);
  -webkit-app-region: no-drag;
}

button.mdp-composer-button {
  height: 24px;
  padding-inline: 5px;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}

.mdp-actionbar {
  flex-wrap: wrap;
  justify-content: space-between;
  padding: 0 var(--mdp-inset) 9px;
}

.mdp-modes, .mdp-context-actions, .mdp-connect-actions, .mdp-footer-actions {
  display: flex;
  flex: none;
  gap: 3px;
  align-items: center;
}

.mdp-device-buttons {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0 var(--mdp-inset) 8px;
  padding: 4px;
  border: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
  border-radius: var(--dsw-radius-md);
  background: var(--mdp-stage);
}

.mdp-panel .mdp-recording {
  color: var(--dsw-alias-state-error-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.mdp-key-item {
  display: flex;
  flex: 1;
  gap: 14px;
  align-items: center;
  justify-content: space-between;
}

.mdp-key-item kbd, .mdp-file-size {
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxxs-11);
  white-space: nowrap;
}

.mdp-files {
  display: flex;
  flex: none;
  flex-direction: column;
  max-height: min(35vh, 248px);
  margin: 0 var(--mdp-inset) 8px;
  overflow: hidden;
  border: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
  border-radius: var(--dsw-radius-md);
  background: var(--mdp-layer);
}

.mdp-files-header {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  padding: 4px 6px 4px 10px;
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
}

.mdp-files-header h3 {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  margin: 0;
  font: var(--dsw-font-xs-13);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mdp-file-list {
  min-height: 0;
  overflow: auto;
  padding: 4px 6px;
  margin: 0;
  list-style: none;
}

.mdp-file-list li {
  display: flex;
  min-width: 0;
  min-height: 29px;
  align-items: center;
  gap: 8px;
}

.mdp-files .mdp-file-label {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  padding-inline: 8px;
  font: var(--dsw-font-xxs-12);
  text-align: start;
}

.mdp-file-label > svg, .mdp-file-size { flex: none; }

.mdp-file-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mdp-files-message {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 6px 10px;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-secondary);
}
.mdp-files-message[role=alert] { color: var(--dsw-alias-state-error-primary); }

.mdp-modes {
  padding: 2px;
  background: var(--mdp-stage);
  border: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
  border-radius: var(--dsw-radius-md);
}

.mdp-modes > button {
  height: 27px;
  gap: 3px;
  padding-inline: 8px;
  color: var(--dsw-alias-label-secondary);
  border-radius: var(--dsw-radius-sm);
  white-space: nowrap;
}

.mdp-modes > button[aria-pressed=true] {
  color: var(--dsw-alias-label-primary);
  background: var(--mdp-layer);
  box-shadow: 0 0 0 var(--dsh-hairline-width, .5px) var(--mdp-line);
}

.mdp-context-actions > button { white-space: nowrap; }

.mdp-grid-toggle[aria-pressed=true] {
  color: var(--mdp-accent);
  background: var(--mdp-tint);
}

.mdp-workspace {
  display: grid;
  flex: 1 1 0;
  grid-template: minmax(140px, 1fr) / minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
  min-height: 0;
  padding: 0 var(--mdp-inset) var(--mdp-inset);
  overflow: auto;
}

.mdp-workspace[data-marking=true] {
  grid-template-rows: minmax(176px, 1fr) auto;
}

@container mdp-panel (min-width: 565px) {
  .mdp-workspace[data-marking=true] {
    grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(210px, 35%);
  }
  .mdp-workspace > .mdp-inspector { max-height: none; }
}

@container mdp-panel (max-width: 325px) {
  .mdp-modes > button { padding-inline: 6px; }
}

.mdp-viewport, .mdp-inspector {
  display: grid;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
  border-radius: var(--dsw-radius-lg);
}

.mdp-viewport {
  position: relative;
  grid-template-rows: minmax(0, 1fr) auto;
  background: var(--mdp-stage);
}

.mdp-stage {
  display: grid;
  min-width: 0;
  min-height: 0;
  place-items: center;
  padding: clamp(10px, 3cqw, 22px);
  background: radial-gradient(ellipse at 50% 12%, color-mix(in srgb, var(--mdp-layer) 65%, transparent), transparent 75%);
  container-type: size;
}

.mdp-placeholder {
  display: grid;
  justify-items: center;
  gap: 9px;
  max-width: 225px;
  padding: 10px;
  color: var(--mdp-muted);
  text-align: center;
}

.mdp-placeholder-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  color: var(--mdp-accent);
  background: var(--mdp-tint);
  border: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
  border-radius: var(--dsw-radius-md);
}

.mdp-placeholder strong {
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-xs-13);
  font-weight: 600;
}

.mdp-connect-actions { gap: 6px; }
.mdp-connect-actions button { min-height: 30px; padding-inline: 13px; }

.mdp-frame {
  position: relative;
  min-width: 0;
  border-radius: var(--dsw-radius-sm);
}

.mdp-surface {
  display: block;
  max-width: 100cqw;
  max-height: 100cqh;
  width: auto;
  height: auto;
  color: var(--mdp-accent);
  border-radius: inherit;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-mask-1) 55%, transparent),
    0 6px 22px color-mix(in srgb, var(--dsw-alias-bg-mask-2) 80%, transparent);
  touch-action: none;
}

.mdp-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  pointer-events: none;
}

.mdp-surface[data-mode=mark] { cursor: crosshair; }
.mdp-surface[data-interactive=true] { cursor: pointer; }
.mdp-surface:focus-visible {
  outline: 1px solid var(--mdp-accent);
  outline-offset: 3px;
}

.mdp-canvas-caption {
  display: grid;
  min-width: 0;
  min-height: 29px;
  align-content: center;
  padding: 5px 10px;
  color: var(--mdp-muted);
  background: color-mix(in srgb, var(--mdp-layer) 74%, var(--mdp-stage));
  border-top: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
  font: var(--dsw-font-xxxs-11);
}

.mdp-inspector {
  grid-template-rows: auto minmax(0, 1fr) auto;
  max-height: min(41vh, 288px);
  background: var(--mdp-base);
}

.mdp-inspector-header {
  display: flex;
  gap: 7px;
  align-items: center;
  padding: 9px 11px 7px;
}

.mdp-inspector-header h3 {
  margin: 0;
  font: var(--dsw-font-xs-13);
  font-weight: 600;
}

.mdp-inspector-header > span {
  min-width: 17px;
  padding: 1px 4px;
  color: var(--mdp-muted);
  background: var(--mdp-stage);
  border-radius: 999px;
  text-align: center;
  font: var(--dsw-font-xxxs-11);
}

.mdp-inspector-scroll {
  min-height: 0;
  padding: 2px 8px 8px;
  overflow: auto;
  scrollbar-gutter: stable;
}

.mdp-inspector-empty {
  display: flex;
  gap: 7px;
  align-items: center;
  min-height: 44px;
  margin: 2px 3px;
  padding: 6px 7px;
  color: var(--mdp-muted);
}

.mdp-inspector-empty svg { flex: none; }

.mdp-annotations {
  display: grid;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.mdp-annotation {
  min-width: 0;
  padding: 2px 6px 4px;
  background: var(--mdp-layer);
  border: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
  border-radius: var(--dsw-radius-sm);
}

.mdp-annotation[data-selected=true] {
  border-color: color-mix(in srgb, var(--mdp-accent) 45%, var(--mdp-line));
  background: color-mix(in srgb, var(--mdp-tint) 42%, var(--mdp-layer));
}

.mdp-annotation-heading {
  display: flex;
  gap: 6px;
  align-items: center;
  color: var(--dsw-alias-label-secondary);
}

.mdp-annotation-heading .mdp-layout-hint { flex: 1 1 0; }
.mdp-annotation-heading .mdp-icon-button { width: 24px; height: 24px; }

.mdp-marker {
  display: grid;
  flex: none;
  width: 19px;
  height: 19px;
  place-items: center;
  padding: 0;
  color: var(--mdp-accent);
  background: var(--mdp-tint);
  border: 0;
  border-radius: 999px;
  font: var(--dsw-font-xxxs-11);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.mdp-annotation-note {
  display: -webkit-box;
  margin: 3px 4px 4px;
  overflow: hidden;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.mdp-note-popup {
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l2);
  position: absolute;
  z-index: 2;
  top: 8px;
  left: 8px;
  display: grid;
  gap: 6px;
  width: min(305px, calc(100% - 16px));
  max-height: calc(100% - 16px);
  padding: 7px 8px 8px;
  overflow: auto;
  background: var(--dsw-alias-bg-layer-2);
  border-radius: var(--dsw-radius-md);
  box-shadow: var(--dsw-elevation-prominent);
}

.mdp-note-popup-header, .mdp-note-popup-footer {
  display: flex;
  gap: 6px;
  align-items: center;
}

.mdp-note-popup-header strong {
  flex: 1 1 auto;
  overflow: hidden;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mdp-note-popup-input {
  min-width: 0;
  min-height: 44px;
  padding: 6px 8px;
  color: inherit;
  font: inherit;
  background: var(--mdp-base);
  border: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
  border-radius: var(--dsw-radius-sm);
  resize: none;
}

.mdp-note-popup-input::placeholder { color: var(--dsw-alias-label-dimmed); }
.mdp-note-popup-input:focus { border-color: var(--mdp-accent); outline: none; }
.mdp-note-popup-footer { justify-content: flex-end; }
.mdp-note-popup-error { color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }

.mdp-textbar {
  margin: 0 var(--mdp-inset) var(--mdp-inset);
}

.mdp-text { flex: 1 1 auto; min-width: 0; min-height: 28px; }

.mdp-footer {
  display: grid;
  gap: 5px;
  padding: 7px 8px;
  border-top: var(--dsh-hairline-width, .5px) solid var(--mdp-line);
}

.mdp-footer-actions { justify-content: flex-end; }

.mdp-feedback, .mdp-notice {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: start;
  margin: 0 var(--mdp-inset) 8px;
  padding: 6px 8px;
  color: var(--dsw-alias-state-error-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
  border-radius: var(--dsw-radius-sm);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.mdp-feedback svg { flex: none; }
.mdp-notice { color: var(--mdp-muted); background: var(--mdp-stage); }
.mdp-status { margin-block: 0; color: var(--mdp-muted); }
`
