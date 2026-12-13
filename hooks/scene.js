export const W = 1600
export const H = 1000
export const COL = 36
export const STEP = 26
export const SEED = 20261202
export const GLYPHS = '侍刀斬武士道忍鬼龍魂義勇仁礼誠忠名心剣影風雷火空無ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ0123456789ABCDEF:=+*{}[]#$%'
export const FADE = { h: 1, n: 0.94, a: 0.84, b: 0.7, c: 0.54, d: 0.38 }

const INK = '#0b0609'
export const GREEN_SHARE = 0.3
export const RAIN_DIM = 0.75

export function createRandom(initialSeed) {
  let seed = initialSeed
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function hash(a, b) {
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

function rain(random) {
  const pickGlyph = () => GLYPHS[Math.floor(random() * GLYPHS.length)]
  const columns = []
  const columnCount = Math.floor(W / COL)
  for (let c = 0; c < columnCount; c++) {
    const x = c * COL + COL / 2
    const depth = 0.35 + hash(c, 5) * 0.65
    const size = Math.round(16 + depth * 9)
    const length1 = 5 + Math.floor(random() * 9)
    const head1 = length1 * STEP + Math.floor(random() * (H / 2 - length1 * STEP))
    const runs = new Map()
    addTrail(runs, head1, length1, pickGlyph)
    if (random() < 0.55) {
      addTrail(runs, head1 + H / 2, 5 + Math.floor(random() * 9), pickGlyph)
    }
    const body = emitRuns(runs, x, (0.65 + depth * 0.35) * RAIN_DIM)
    const seconds = (H / (30 + depth * 90)).toFixed(1)
    const kind = hash(c, 9) < GREEN_SHARE ? 'r g' : 'r'
    columns.push(
      `<g class="${kind}" style="animation-duration:${seconds}s" font-size="${size}">` +
        `${body}<g transform="translate(0 -${H})">${body}</g></g>`,
    )
  }
  return columns.join('')
}

const STYLE =
  `text{font-family:'JetBrains Mono',Menlo,'Hiragino Sans',monospace;font-weight:700;text-anchor:middle}` +
  `.r{animation:fall linear infinite}` +
  `@keyframes fall{from{transform:translateY(0)}to{transform:translateY(${H}px)}}` +
  `.h{fill:#ffb3c0}.n{fill:#ff5470}.a,.b,.c,.d{fill:#ff1f3d}` +
  `.g .h{fill:#b3ffcc}.g .n{fill:#7dffa8}.g .a,.g .b,.g .c,.g .d{fill:#00e85c}` +
  `@media (prefers-reduced-motion:reduce){.r{animation:none}}`

const DEFS =
  `<defs>` +
  `<radialGradient id="calm" cx="0.5" cy="0.5" r="0.6"><stop offset="0" stop-color="${INK}" stop-opacity="0.72"/><stop offset="0.55" stop-color="${INK}" stop-opacity="0.45"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></radialGradient>` +
  `</defs>`

export function buildScene() {
  const random = createRandom(SEED)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${STYLE}</style>` +
    DEFS +
    `<rect width="${W}" height="${H}" fill="${INK}"/>` +
    rain(random) +
    `<rect width="${W}" height="${H}" fill="url(#calm)"/>` +
    `</svg>`
  )
}
