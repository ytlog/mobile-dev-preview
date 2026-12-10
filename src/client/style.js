export const style = `
.mdp-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font: var(--dsw-font-xxs-12);
}

.mdp-panel *, .mdp-panel { box-sizing: border-box; }

.mdp-toolbar, .mdp-actionbar, .mdp-textbar, .mdp-footer-actions {
  display: flex;
  flex: none;
  gap: 4px;
  align-items: center;
  min-width: 0;
}

.mdp-toolbar {
  height: 38px;
  padding: 0 8px;
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l3);
}

.mdp-actionbar {
  flex-wrap: wrap;
  min-height: 38px;
  padding: 4px 8px;
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l3);
}

.mdp-actionbar button {
  padding-inline: 8px;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}

.mdp-actionbar button[aria-pressed=true] {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.mdp-device-picker {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
}

.mdp-panel .mdp-device-trigger {
  justify-content: space-between;
  width: 100%;
  min-width: 0;
  padding-inline: 8px;
  background: var(--dsw-alias-bg-layer-1);
}

.mdp-device-trigger > svg, .mdp-title-icon {
  flex: none;
  color: var(--dsw-alias-label-secondary);
}

.mdp-device-label, .mdp-layout-hint {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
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

.mdp-content {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
}

.mdp-stage {
  display: grid;
  flex: 1 1 0;
  min-width: 0;
  min-height: 120px;
  place-items: center;
  padding: 12px;
  background: var(--dsw-alias-bg-layer-1);
  container-type: size;
}

.mdp-content[data-marking=true] .mdp-stage {
  flex: 1 0 clamp(150px, 45vh, 520px);
}

.mdp-placeholder {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 8px;
  color: var(--dsw-alias-label-tertiary);
  text-align: center;
}

.mdp-placeholder small {
  color: var(--dsw-alias-label-tertiary);
  font: var(--dsw-font-xxxs-11);
}

.mdp-surface {
  display: block;
  max-width: 100cqw;
  max-height: 100cqh;
  width: auto;
  height: auto;
  color: var(--dsw-alias-state-business-primary);
  border-radius: var(--dsw-radius-sm);
  box-shadow: 0 0 0 var(--dsh-hairline-width, .5px) var(--dsw-alias-border-l2);
  touch-action: none;
}

.mdp-surface[hidden] { display: none; }
.mdp-surface[data-mode=mark] { cursor: crosshair; }
.mdp-surface[data-mode=control] { cursor: pointer; }
.mdp-surface:focus-visible {
  outline: 1px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
}

.mdp-mark-guide, .mdp-preview-status {
  flex: none;
  min-height: 26px;
  padding: 6px 12px;
}

.mdp-mark-guide {
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l3);
}

.mdp-preview-status {
  display: flex;
  gap: 6px;
  align-items: center;
  border-top: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l3);
}

.mdp-status, .mdp-layout-hint {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font: var(--dsw-font-xxs-12);
}

.mdp-feedback {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: start;
  padding: 6px 12px;
  color: var(--dsw-alias-state-error-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.mdp-feedback svg { flex: none; }

.mdp-annotations {
  display: grid;
  flex: none;
  margin: 0;
  padding: 0 10px;
  border-top: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l3);
  list-style: none;
}

.mdp-annotation {
  display: flex;
  gap: 6px;
  align-items: start;
  min-width: 0;
  padding: 9px 0;
}

.mdp-annotation + .mdp-annotation {
  border-top: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l3);
}

.mdp-marker {
  display: grid;
  flex: none;
  width: 19px;
  height: 19px;
  margin-top: 4px;
  place-items: center;
  color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-state-business-tertiary);
  border-radius: var(--dsw-radius-full, 999px);
  font: var(--dsw-font-xxxs-11);
  font-variant-numeric: tabular-nums;
}

.mdp-annotation-body {
  display: grid;
  flex: 1 1 0;
  gap: 4px;
  min-width: 0;
}

.mdp-note {
  width: 100%;
  min-height: 44px;
  padding: 6px 8px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  font: inherit;
  resize: vertical;
}

.mdp-note::placeholder { color: var(--dsw-alias-label-dimmed); }
.mdp-note:focus {
  border-color: var(--dsw-alias-state-business-primary);
  outline: none;
}

.mdp-textbar, .mdp-footer {
  padding: 6px 8px;
  border-top: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l3);
}

.mdp-text {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 28px;
}

.mdp-footer {
  display: grid;
  flex: none;
  gap: 4px;
}

.mdp-footer-actions { justify-content: end; }
.mdp-footer .mdp-status { padding-inline: 4px; }
`
