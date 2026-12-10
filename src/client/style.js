export const style = `
.mdp-panel{height:100%;min-height:0;overflow:auto;box-sizing:border-box;padding:12px;display:flex;flex-direction:column;gap:10px;color:inherit;font:inherit}
.mdp-panel *{box-sizing:border-box}
.mdp-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.mdp-select,.mdp-text,.mdp-note{font:inherit;color:inherit;background:transparent;border:1px solid color-mix(in srgb,currentColor 24%,transparent);border-radius:6px;padding:5px 7px;min-width:0}
.mdp-select{flex:1}.mdp-note{flex:1;min-height:42px;resize:vertical}.mdp-text{flex:1}
.mdp-button{font:inherit;color:inherit;padding:5px 8px;border-radius:6px;cursor:pointer;background:color-mix(in srgb,currentColor 7%,transparent);border:1px solid color-mix(in srgb,currentColor 19%,transparent)}
.mdp-button:disabled{opacity:.42;cursor:default}.mdp-button[aria-pressed=true],.mdp-primary{border-color:#7188e9;background:color-mix(in srgb,#7188e9 24%,transparent)}
.mdp-button:focus-visible,.mdp-surface:focus-visible{outline:2px solid #7188e9;outline-offset:2px}
.mdp-status{font-size:12px;opacity:.78}.mdp-error{border-left:2px solid #e87967;padding-left:8px;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}
.mdp-stage{min-height:120px;display:grid;place-items:center;padding:6px;background:#141824;border-radius:9px;overflow:hidden}
.mdp-surface{display:block;max-width:100%;width:auto;height:auto;max-height:56vh;object-fit:contain;touch-action:none;outline:none}
.mdp-surface[data-mode=mark]{cursor:crosshair}.mdp-surface[data-mode=control]{cursor:pointer}.mdp-placeholder{color:#c0c8d8;font-size:12px;text-align:center}
.mdp-annotation{display:flex;align-items:flex-start;gap:6px}.mdp-marker{font-size:12px;min-width:20px;text-align:center;color:#f16b54;padding-top:5px}
.mdp-composer{background:none;border:0;color:inherit;opacity:.75;border-radius:4px;padding:3px 5px;font:inherit;cursor:pointer}
`
