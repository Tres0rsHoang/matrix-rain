import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const W = 1600
const H = 1000
const COL = 32
const STEP = 26
const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:=+*{}[]#$%01'
const FADE = { h: 1, n: 0.8, a: 0.65, b: 0.45, c: 0.28, d: 0.14 }
const CSS_MAX_LENGTH = 100000

function createRandom(initialSeed) {
  let seed = initialSeed
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function hash(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h = h ^ (h >>> 16)
  return (h >>> 0) / 4294967296
}

function fadeClass(index, length) {
  if (index === 0) return 'h'
  if (index < 3) return 'n'
  return 'abcd'[Math.min(3, Math.floor((index / length) * 4))]
}

function addTrail(runs, head, length, pickGlyph) {
  for (let i = 0; i < length; i++) {
    const cls = fadeClass(i, length)
    const run = runs.get(cls) ?? { ys: [], text: '' }
    run.ys.push(head - i * STEP)
    run.text += pickGlyph()
    runs.set(cls, run)
  }
}

function emitRuns(runs, x, dim) {
  let out = ''
  for (const [cls, { ys, text }] of runs) {
    const alpha = (FADE[cls] * dim).toFixed(2)
    out += `<text class="${cls}" fill-opacity="${alpha}" x="${ys.map(() => x).join(' ')}" y="${ys.join(' ')}">${text}</text>`
  }
  return out
}

export function buildScene() {
  const random = createRandom(20261202)
  const pickGlyph = () => GLYPHS[Math.floor(random() * GLYPHS.length)]
  const columns = []
  const columnCount = Math.floor(W / COL)

  for (let c = 0; c < columnCount; c++) {
    const x = c * COL + COL / 2
    const depth = 0.35 + hash(c, 5) * 0.65
    const size = Math.round(14 + depth * 8)
    const length1 = 5 + Math.floor(random() * 9)
    const head1 = length1 * STEP + Math.floor(random() * (H / 2 - length1 * STEP))
    const runs = new Map()
    addTrail(runs, head1, length1, pickGlyph)
    if (random() < 0.55) {
      addTrail(runs, head1 + H / 2, 5 + Math.floor(random() * 9), pickGlyph)
    }
    const body = emitRuns(runs, x, 0.55 + depth * 0.45)
    const seconds = (H / (30 + depth * 90)).toFixed(1)
    columns.push(
      `<g class="r" style="animation-duration:${seconds}s" font-size="${size}">` +
        `${body}<g transform="translate(0 -${H})">${body}</g></g>`,
    )
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>` +
    `text{font-family:Menlo,'Hiragino Sans',monospace;text-anchor:middle}` +
    `.r{animation:fall linear infinite}` +
    `@keyframes fall{from{transform:translateY(0)}to{transform:translateY(${H}px)}}` +
    `@media (prefers-reduced-motion:reduce){.r{animation:none}}` +
    `.h{fill:#eaffee}.n{fill:#7dff9e}.a,.b,.c,.d{fill:#00c847}` +
    `</style>` +
    `<rect width="${W}" height="${H}" fill="#030a05"/>` +
    columns.join('') +
    `</svg>`
  )
}

export const COLORS = {
  canvas: '#030805',
  chrome: '#030805',
  toolbar: '#06100a',
  toolbarForeground: '#c9ffd4',
  toolbarBorder: '#1f5a2e',
  toolbarControl: '#0c2013',
  toolbarControlForeground: '#8fe6a2',
  toolbarControlHover: '#0e2416',
  surface: '#06100a',
  surfaceRaised: '#0c2013',
  surfaceOverlay: '#0e2416',
  text: '#c9ffd4',
  textMuted: '#8fe6a2',
  border: '#1f5a2e',
  input: '#0c2013',
  focus: '#00ff66',
  accent: '#00ff66',
  accentForeground: '#021006',
  secondary: '#0c2013',
  secondaryForeground: '#c9ffd4',
  muted: '#0c2013',
  mutedForeground: '#5fb874',
  placeholder: '#3f8a52',
  secondaryLabel: '#8fe6a2',
  iconMuted: '#5fb874',
  error: '#ff4d5e',
  errorForeground: '#ffe5e8',
  errorSurface: '#2a0a0f',
  warning: '#e6c229',
  warningForeground: '#1a1400',
  warningSurface: '#241e05',
  update: '#2ee6c8',
  updateForeground: '#02130f',
  updateSurface: '#06201b',
  accentSurface: '#0a2a14',
  accentSurfaceForeground: '#7dff9e',
  messageSurface: '#0a1f10',
  messageForeground: '#eaffee',
  messageAction: '#0c2013',
  messageActionForeground: '#7dff9e',
  messageActionHover: '#123a1e',
  codeBackground: '#020703',
  codeForeground: '#7dff9e',
  searchMatchBackground: '#1f5a2e',
  searchMatchForeground: '#eaffee',
  searchMatchActiveBackground: '#00ff66',
  searchMatchActiveForeground: '#021006',
  sidebar: '#030805',
  sidebarForeground: '#c9ffd4',
  sidebarMutedForeground: '#5fb874',
  sidebarControlSurface: '#0c2013',
  sidebarRowHover: '#0a1a0f',
  sidebarRowActive: '#0e2416',
  sidebarRowSelected: '#0e2416',
  sidebarBorder: '#123a1e',
  terminalBackground: '#020703',
  terminalForeground: '#7dff9e',
  terminalCursor: '#00ff66',
  terminalSelection: '#1f5a2e',
  terminalScrollbar: '#1f5a2e',
  terminalScrollbarHover: '#2f8a46',
}

function buildCss(sceneDataUri) {
  const mono = `Menlo, ui-monospace, 'SF Mono', monospace`
  return [
    `[data-workspace-area="conversation"]{background:linear-gradient(rgba(3,8,5,.62),rgba(3,8,5,.62)),url("${sceneDataUri}") center/cover no-repeat,#030a05 !important}`,
    `.messages-timeline-scroll{background:transparent !important}`,
    `.chat-markdown,.composer-tiptap,[data-user-message-bubble],[data-chat-header]{font-family:${mono} !important}`,
    `.chat-markdown{font-size:14px;line-height:22px;color:#c9ffd4}`,
    `.chat-markdown h1,.chat-markdown h2,.chat-markdown h3,.chat-markdown h4{color:#7dff9e !important;font-weight:700}`,
    `.chat-markdown a{color:#00ff66 !important}`,
    `[data-user-message-bubble]{background:#0a1f10 !important;color:#eaffee !important;border:1px solid #00ff66 !important;border-radius:4px !important;box-shadow:0 0 12px #00ff6633 !important}`,
    `[data-message-role="assistant"] .chat-markdown{background:rgba(6,16,10,.82);border:1px solid #1f5a2e;border-radius:4px;padding:14px}`,
    `.chat-markdown-codeblock{border:1px solid #1f5a2e !important;border-radius:3px !important}`,
    `[data-slot="composer-host"]{background:rgba(6,16,10,.9) !important;border:1px solid #1f5a2e !important;border-radius:4px !important}`,
    `[data-slot="composer-host"]:focus-within{border-color:#00ff66 !important;box-shadow:0 0 10px #00ff6633 !important}`,
    `::selection{background:#00ff6655;color:#eaffee}`,
    `::-webkit-scrollbar-thumb{background:#1f5a2e;border-radius:4px}`,
    `::-webkit-scrollbar-thumb:hover{background:#2f8a46}`,
    `[data-slot="scroll-area-thumb"]{background:#1f5a2e !important}`,
  ].join('\n')
}

export function buildTheme() {
  const scene = buildScene()
  const sceneDataUri = `data:image/svg+xml;base64,${Buffer.from(scene, 'utf8').toString('base64')}`
  const css = buildCss(sceneDataUri)
  if (css.length > CSS_MAX_LENGTH) {
    throw new Error(`Theme CSS is ${css.length} characters; T3 Code allows ${CSS_MAX_LENGTH}. Raise COL or shorten trails.`)
  }
  return { name: 'Matrix rain', appearance: 'dark', version: 1, accent: COLORS.accent, canvas: COLORS.canvas, colors: COLORS, css }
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
