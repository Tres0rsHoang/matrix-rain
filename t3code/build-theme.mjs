import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildScene } from '../hooks/scene.js'

const CSS_MAX_LENGTH = 100000

export { buildScene }

export const COLORS = {
  canvas: '#0b0709',
  chrome: '#0b0709',
  toolbar: '#120b0d',
  toolbarForeground: '#f3e9dc',
  toolbarBorder: '#3a1820',
  toolbarControl: '#1a1013',
  toolbarControlForeground: '#d2c3b3',
  toolbarControlHover: '#24151a',
  surface: '#120b0d',
  surfaceRaised: '#1a1013',
  surfaceOverlay: '#1e1316',
  text: '#f3e9dc',
  textMuted: '#d2c3b3',
  border: '#3a1820',
  input: '#1a1013',
  focus: '#ff3355',
  accent: '#ff3355',
  accentForeground: '#14040a',
  secondary: '#1a1013',
  secondaryForeground: '#f3e9dc',
  muted: '#1a1013',
  mutedForeground: '#a08f84',
  placeholder: '#7d6c63',
  secondaryLabel: '#d2c3b3',
  iconMuted: '#a08f84',
  error: '#ff5a3c',
  errorForeground: '#ffe9e3',
  errorSurface: '#2a0d08',
  warning: '#f0b429',
  warningForeground: '#1a1200',
  warningSurface: '#261c05',
  update: '#3dff8a',
  updateForeground: '#02140a',
  updateSurface: '#06200f',
  accentSurface: '#2a0a12',
  accentSurfaceForeground: '#ff8a9c',
  messageSurface: '#1c0b10',
  messageForeground: '#fff1f3',
  messageAction: '#1a1013',
  messageActionForeground: '#ff8a9c',
  messageActionHover: '#2a1419',
  codeBackground: '#070305',
  codeForeground: '#7dff9e',
  searchMatchBackground: '#5a1d2a',
  searchMatchForeground: '#fff1f3',
  searchMatchActiveBackground: '#ff3355',
  searchMatchActiveForeground: '#14040a',
  sidebar: '#0b0709',
  sidebarForeground: '#f3e9dc',
  sidebarMutedForeground: '#a08f84',
  sidebarControlSurface: '#1a1013',
  sidebarRowHover: '#170d10',
  sidebarRowActive: '#24121a',
  sidebarRowSelected: '#24121a',
  sidebarBorder: '#2a1419',
  terminalBackground: '#070305',
  terminalForeground: '#7dff9e',
  terminalCursor: '#ff3355',
  terminalSelection: '#5a1d2a',
  terminalScrollbar: '#3a1820',
  terminalScrollbarHover: '#6b2330',
}

function buildCss(sceneDataUri) {
  const mono = `'JetBrains Mono', 'JetBrainsMono Nerd Font', Menlo, ui-monospace, monospace`
  const chamfer = 'polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px)'
  const cutEdge = (dir, color, width, corner) => `linear-gradient(${dir},transparent 50%,${color} 50%,${color} calc(50% + ${width}px),transparent calc(50% + ${width}px)) ${corner}/12px 12px no-repeat border-box`
  return [
    `[data-workspace-area="conversation"]{background:linear-gradient(rgba(11,7,9,.3),rgba(11,7,9,.3)),url("${sceneDataUri}") center/cover no-repeat,#0b0609 !important}`,
    `.messages-timeline-scroll{background:transparent !important}`,
    `.chat-markdown,.chat-markdown *,.composer-tiptap,.composer-tiptap *,[data-user-message-bubble],[data-user-message-bubble] *,[data-chat-header],[data-timeline-row-kind]{font-family:${mono} !important;font-variant-ligatures:contextual}`,
    `.chat-markdown{font-size:16px;line-height:25px;color:#f3e9dc}`,
    `.chat-markdown h1,.chat-markdown h2,.chat-markdown h3,.chat-markdown h4{color:#ff5c74 !important;font-weight:700;letter-spacing:1px}`,
    `.chat-markdown a{color:#ff6b81 !important}`,
    `.chat-markdown code{color:#7dff9e}`,
    `[data-user-message-bubble]{background:#1c0b10 !important;color:#fff1f3 !important;border:1px solid #ff3355 !important;border-right-width:3px !important;border-radius:0 !important;box-shadow:0 0 14px #ff335540 !important}`,
    `[data-message-role="assistant"] .chat-markdown{background:${cutEdge('to bottom right', '#ff3355', 2, 'top left')},${cutEdge('to top left', '#5a1d2a', 1, 'bottom right')},rgba(15,9,11,.94);border:1px solid #5a1d2a;border-left:3px solid #ff3355;clip-path:${chamfer};padding:16px}`,
    `.chat-markdown-codeblock{border:1px solid #3a1820 !important;border-radius:0 !important}`,
    `[data-slot="composer-host"]{background:rgba(18,11,13,.92) !important;border:1px solid #3a1820 !important;border-radius:2px !important}`,
    `[data-slot="composer-host"]:focus-within{border-color:#ff3355 !important;box-shadow:0 0 12px #ff335540 !important}`,
    `::selection{background:#ff335555;color:#fff1f3}`,
    `::-webkit-scrollbar-thumb{background:#3a1820;border-radius:2px}`,
    `::-webkit-scrollbar-thumb:hover{background:#6b2330}`,
    `[data-slot="scroll-area-thumb"]{background:#3a1820 !important}`,
  ].join('\n')
}

export function buildTheme() {
  const scene = buildScene()
  const sceneDataUri = `data:image/svg+xml;base64,${Buffer.from(scene, 'utf8').toString('base64')}`
  const css = buildCss(sceneDataUri)
  if (css.length > CSS_MAX_LENGTH) {
    throw new Error(`Theme CSS is ${css.length} characters; T3 Code allows ${CSS_MAX_LENGTH}. Raise COL in hooks/scene.js or shorten trails.`)
  }
  return { name: 'Matrix Ronin', appearance: 'dark', version: 1, accent: COLORS.accent, canvas: COLORS.canvas, colors: COLORS, css }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outPath = process.argv[2]
  const json = JSON.stringify(buildTheme(), null, 2)
  if (outPath) {
    writeFileSync(outPath, json + '\n')
    console.error(`wrote ${outPath} (${json.length} chars)`)
  } else {
    process.stdout.write(json + '\n')
  }
}
