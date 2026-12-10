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
        'surface-2': '#0c2013',
        'surface-3': '#0e2416',
        'text-primary': '#c9ffd4',
        'text-secondary': '#8fe6a2',
        'text-muted': '#5fb874',
      },
    },
    git: { added: '#39ff14', removed: '#ff4d5e', modified: '#e6c229' },
  },
})

// ---------- Scene ----------
// The rain is plain CSS animation inside the SVG: each glyph column slides
// down at its own speed and wraps. No shader, so it moves from the first frame
// with no wait for a GPU pass to start. Under Reduce Motion the app strips the
// animation and the columns rest where they are drawn.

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

// A small integer hash: each column's depth (size, brightness, speed).
function hash(a: number, b: number): number {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h = h ^ (h >>> 16)
  return (h >>> 0) / 4294967296
}

// A column's glyphs, grouped by fade class: class -> y positions and glyphs.
type Runs = Map<string, { ys: number[]; text: string }>

function trail(runs: Runs, head: number, len: number): void {
  // Glyphs of one fade class share a tag, to keep the scene short: the
  // desktop app drops a scene whose markup grows too long.
  for (let i = 0; i < len; i++) {
    const cls = i === 0 ? 'h' : i < 3 ? 'n' : ('abcd'[Math.min(3, Math.floor((i / len) * 4))] ?? 'd')
    const run = runs.get(cls) ?? { ys: [], text: '' }
    run.ys.push(head - i * STEP)
    run.text += pick()
    runs.set(cls, run)
  }
}

// How much each fade class shows, before the column's depth dims it.
const FADE: Record<string, number> = { h: 1, n: 0.8, a: 0.65, b: 0.45, c: 0.28, d: 0.14 }

// One <text> per class a column, each glyph placed by the x/y lists, instead
// of one tag per glyph: far fewer nodes for the app to lay out and animate.
// Fading is fill-opacity on the text, never opacity on a tag or group: opacity
// makes the browser paint each one offscreen and blend it, every frame, which
// halves the frame rate of the moving rain (measured: 30 fps against 60).
function emit(runs: Runs, x: number, dim: number): string {
  let out = ''
  for (const [cls, { ys, text }] of runs) {
    const alpha = ((FADE[cls] ?? 1) * dim).toFixed(2)
    out += `<text class="${cls}" fill-opacity="${alpha}" x="${ys.map(() => x).join(' ')}" y="${ys.join(' ')}">${text}</text>`
  }
  return out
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
    const len1 = 5 + Math.floor(rand() * 9)
    const head1 = len1 * STEP + Math.floor(rand() * (H / 2 - len1 * STEP))
    const runs: Runs = new Map()
    trail(runs, head1, len1)
    if (rand() < 0.55) {
      const len2 = 5 + Math.floor(rand() * 9)
      trail(runs, head1 + H / 2, len2)
    }
    // The column falls one screen height per loop; a copy one screen above it
    // fills in from the top, so the loop seam is invisible. At rest (Reduce
    // Motion) the copy sits off screen and the column shows as drawn.
    const body = emit(runs, x, 0.55 + depth * 0.45)
    const secs = (H / (30 + depth * 90)).toFixed(1) // far columns fall slower
    columns.push(
      `<g class="r" style="animation-duration:${secs}s" font-size="${size}">` +
        `${body}<g transform="translate(0 -${H})">${body}</g></g>`,
    )
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>` +
    `text{font-family:Menlo,'Hiragino Sans',monospace;text-anchor:middle}` +
    `.r{animation:fall linear infinite}` +
    `@keyframes fall{from{transform:translateY(0)}to{transform:translateY(${H}px)}}` +
    `.h{fill:#eaffee}.n{fill:#7dff9e}.a,.b,.c,.d{fill:#00c847}` +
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
  backdrop: { scene: 'matrix', glass: { blur: 0, tint: '#020703', opacity: 0.3 } },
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
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="Green code streams falling down a black screen" />
  })
}
