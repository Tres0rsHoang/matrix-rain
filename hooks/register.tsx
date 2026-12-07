import type { Register, ThemeSetArgs, ThemeSound } from 'claude-code'

import { makeColors } from './make-colors.js'

// ---------- Colors: phosphor green on near-black, dark mode only ----------

const { theme, problems } = makeColors({
  label: 'Matrix rain',
  only: 'dark',
  roles: { accent: '#00ff66', danger: '#ff4d5e', success: '#39ff14', warning: '#e6c229', pro: '#2ee6c8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#030805',
        'surface-1': '#06100a',
        'surface-2': '#09160d',
        'surface-3': '#0c1b10',
        'text-primary': '#c9ffd4',
        'text-secondary': '#8fe6a2',
        'text-muted': '#5fb874',
      },
    },
    git: { added: '#39ff14', removed: '#ff4d5e', modified: '#e6c229' },
  },
})

// ---------- Scene ----------
// This SVG is the still frame the app shows first (and alone under Reduce
// Motion or on mobile). The shader in rain.ts then slides each of its glyph
// columns down, so the first moving frame is this picture exactly.
// Keep W, H, COL and hash() in step with rain.ts, and keep the ground flat:
// anything behind the glyphs slides with its column.

const W = 1600
const H = 1000
const COL = 32 // column width
const STEP = 26 // glyph spacing in a column
// Half-width katakana, digits and a few symbols. No <, > or &, which the SVG would need escaped.
const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:=+*{}[]#$%01'

// A fixed seed, so every session draws the same rain.
let seed = 20261202
const rand = (): number => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
const pick = (): string => GLYPHS[Math.floor(rand() * GLYPHS.length)] ?? '0'

// The same integer hash as rain.ts, so a column's depth (and so its speed
// there) agrees on both sides.
function hash(a: number, b: number): number {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h = h ^ (h >>> 16)
  return (h >>> 0) / 4294967296
}

function trail(x: number, head: number, len: number): string {
  const glyphs: string[] = []
  for (let i = 0; i < len; i++) {
    const y = head - i * STEP
    const fade = 1 - i / len
    const cls = i === 0 ? 'h' : i < 3 ? 'n' : 't'
    const op = (i === 0 ? 1 : fade * 0.85).toFixed(2)
    glyphs.push(`<text x="${x}" y="${y}" class="${cls}" opacity="${op}">${pick()}</text>`)
  }
  return glyphs.join('')
}

function buildScene(): string {
  const columns: string[] = []
  const cols = Math.floor(W / COL)

  for (let c = 0; c < cols; c++) {
    const x = c * COL + COL / 2
    const depth = 0.35 + hash(c, 5) * 0.65 // far columns are dimmer, smaller, slower
    const size = Math.round(14 + depth * 8)

    // One or two trails a column, each wholly on screen so none shows a cut
    // tail when the column wraps from the bottom back to the top.
    const len1 = 6 + Math.floor(rand() * 12)
    const head1 = len1 * STEP + Math.floor(rand() * (H / 2 - len1 * STEP))
    let body = trail(x, head1, len1)
    if (rand() < 0.55) {
      const len2 = 6 + Math.floor(rand() * 12)
      body += trail(x, head1 + H / 2, len2)
    }
    columns.push(`<g font-size="${size}" opacity="${depth.toFixed(2)}">${body}</g>`)
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>` +
    `text{font-family:ui-monospace,Menlo,monospace;text-anchor:middle}` +
    `.h{fill:#eaffee}.n{fill:#7dff9e}.t{fill:#00c847}` +
    `</style>` +
    `<!-- ground -->` +
    `<rect width="${W}" height="${H}" fill="#030a05"/>` +
    `<!-- rain -->` +
    columns.join('') +
    `</svg>`
  )
}

const SCENE = buildScene()

// ---------- Messages: terminal-like boxes ----------

const panel = '#06100a'
const STYLE: ThemeSetArgs['style'] = {
  Text: { fontFamily: ['code'], fontSize: 14, lineHeight: 22 },
  Heading: { fontFamily: ['code'], color: '#7dff9e', fontWeight: 'bold' },
  UserMessage: {
    fontFamily: ['code'],
    color: '#eaffee',
    backgroundColor: '#0a1f10',
    borderColor: '#00ff66',
    borderWidth: 1,
    radius: 4,
    padding: 12,
    shadow: { x: 0, y: 0, blur: 12, color: '#00ff6633' },
  },
  AssistantMessage: {
    color: '#c9ffd4',
    backgroundColor: panel,
    borderColor: '#1f5a2e',
    borderWidth: 1,
    radius: 4,
    padding: 14,
  },
  ToolUse: { color: '#7dff9e', fontFamily: ['code'], backgroundColor: panel, borderColor: '#1f5a2e', radius: 3, paddingX: 8 },
}

// ---------- Sound: soft hum and short terminal beeps ----------

const SOUND: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'sine', notes: ['A1'], drone: true, gain: 0.06 },
      { wave: 'square', notes: ['C6', 'E6', 'G6', 'A6'], scatter: 0.4, gain: 0.02 },
    ],
  },
  cues: {
    send: { layers: [{ wave: 'square', notes: ['E5', 'A5'], step: 0.05, gain: 0.08 }] },
    tool: { layers: [{ wave: 'square', notes: ['A6'], gain: 0.03 }] },
    done: { layers: [{ wave: 'triangle', notes: ['A5', 'C6', 'E6'], step: 0.07, gain: 0.1 }] },
  },
}

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  // No blur: re-blurring a moving backdrop under every panel each frame is costly.
  backdrop: { scene: 'matrix', glass: { blur: 0, tint: '#020703', opacity: 0.78 } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set
    try {
      set = await $.theme.set({ ...BASE, style: STYLE, sound: SOUND })
    } catch (error) {
      $.ui.log(`matrix-rain: full look refused, falling back: ${String(error)}`)
      set = await $.theme.set(BASE)
    }
    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)

    return (
      <Shader module="./rain.ts">
        <Svg source={SCENE} alt="Green code streams falling down a black screen" />
      </Shader>
    )
  })
}
