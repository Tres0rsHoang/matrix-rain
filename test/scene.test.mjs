import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildScene, createRandom, hash, GLYPHS, GREEN_SHARE, RAIN_DIM, SEED, W, COL, FADE } from '../hooks/scene.js'

const scene = buildScene()

test('scene is deterministic', () => {
  assert.equal(scene, buildScene())
})

test('scene is one svg root that fills any screen', () => {
  assert.ok(scene.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'))
  assert.ok(scene.endsWith('</svg>'))
  assert.match(scene, /viewBox="0 0 1600 1000"/)
  assert.match(scene, /preserveAspectRatio="x(Min|Mid|Max)Y(Min|Mid|Max) slice"/)
})

test('scene stays well under the desktop length cap', () => {
  assert.ok(scene.length < 55000, `scene is ${scene.length} characters`)
})

test('glyphs and text bodies need no escaping', () => {
  assert.doesNotMatch(GLYPHS, /[<>&]/)
  const bodies = [...scene.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1])
  assert.equal(bodies.length, (scene.match(/<text\b/g) ?? []).length, 'a text body holds a stray <')
  assert.ok(bodies.length > Math.floor(W / COL))
  for (const body of bodies) assert.doesNotMatch(body, /[<>&]/)
})

test('fades use fill-opacity, never opacity on a tag or group', () => {
  assert.doesNotMatch(scene, /(^|[^-\w])opacity\s*[=:]/)
})

test('scene holds no pictures, scripts, links or comments the engine refuses', () => {
  assert.doesNotMatch(scene, /<(image|foreignObject|script|use|iframe)\b/i)
  assert.doesNotMatch(scene, /href|CDATA|<!--|\/\*|@import|data:|\son[a-z]+=|url\((?!#)/i)
})

test('every animation stops under reduced motion', () => {
  const animated = new Set([...scene.matchAll(/\.([\w-]+)\{[^}]*animation:/g)].map(m => m[1]))
  assert.ok(animated.size >= 1, `found only ${[...animated]}`)
  const reduced = scene.match(/prefers-reduced-motion:reduce\)\{([^{]+)\{animation:none/)
  assert.ok(reduced, 'no reduced-motion rule')
  const stopped = new Set(reduced[1].split(',').map(s => s.trim().replace(/^\./, '')))
  for (const name of animated) assert.ok(stopped.has(name), `.${name} keeps moving under reduced motion`)
})

test('every keyframes name used is defined', () => {
  const used = new Set([...scene.matchAll(/animation:([\w-]+) /g)].map(m => m[1]))
  assert.ok(used.size >= 1)
  for (const name of used) assert.match(scene, new RegExp(`@keyframes ${name}\\{`))
})

test('every url(#id) points at a defined gradient', () => {
  const refs = [...scene.matchAll(/url\(#([\w-]+)\)/g)].map(m => m[1])
  assert.ok(refs.length > 0)
  for (const id of refs) assert.match(scene, new RegExp(`id="${id}"`))
})

test('tags are balanced', () => {
  const stack = []
  for (const [tag, close, name, self] of scene.matchAll(/<(\/)?([a-zA-Z]+)[^>]*?(\/)?>/g)) {
    if (self) continue
    if (close) assert.equal(stack.pop(), name, `unbalanced ${tag}`)
    else stack.push(name)
  }
  assert.deepEqual(stack, [])
})

test('each glyph run has one x and one y per glyph', () => {
  for (const [, xs, ys, body] of scene.matchAll(/<text[^>]*?x="([^"]+)" y="([^"]+)"[^>]*>([^<]*)<\/text>/g)) {
    const xCount = xs.split(' ').length
    const yCount = ys.split(' ').length
    if (xCount === 1 && yCount === 1) continue
    assert.equal(xCount, [...body].length)
    assert.equal(yCount, [...body].length)
  }
})

test('the random source is deterministic and stays in [0, 1)', () => {
  const a = createRandom(SEED)
  const b = createRandom(SEED)
  for (let i = 0; i < 1000; i++) {
    const v = a()
    assert.equal(v, b())
    assert.ok(v >= 0 && v < 1)
  }
  for (const [x, y] of [[0, 0], [-1, 5], [2 ** 31, 7], [123456, -987654]]) {
    const h = hash(x, y)
    assert.ok(h >= 0 && h < 1)
    assert.equal(h, hash(x, y))
  }
})

test('the rain uses JetBrains Mono and about the asked share of green columns', () => {
  assert.match(scene, /text\{font-family:'JetBrains Mono'/)
  const columns = (scene.match(/<g class="r[ "]/g) ?? []).length
  const green = (scene.match(/<g class="r g"/g) ?? []).length
  assert.equal(columns, Math.floor(W / COL))
  assert.ok(green / columns > GREEN_SHARE - 0.1 && green / columns < GREEN_SHARE + 0.1, `${green} of ${columns}`)
})

test('the scene is plain: no ninja, sun, mountains, petals, slash or seal', () => {
  assert.doesNotMatch(scene, /bushido\.sys|ronin@/)
  const plainTexts = [...scene.matchAll(/<text(?![^>]*class="[a-dhn]")[^>]*>/g)]
  assert.deepEqual(plainTexts, [], 'a text outside the rain')
  assert.doesNotMatch(scene, /<circle\b|class="(p|s|wind|slash|glint|k)"|#1b0b11|url\(#(sun|halo|mist)\)|#c8102e/)
  const paths = (scene.match(/<path\b/g) ?? []).length
  assert.equal(paths, 0)
})

test('a calm vignette sits over the rain, behind the chat', () => {
  assert.match(scene, /<\/g><\/g><rect width="1600" height="1000" fill="url\(#calm\)"\/><\/svg>$/)
  const grad = scene.match(/<radialGradient id="calm"[^>]*>(.*?)<\/radialGradient>/)
  assert.ok(grad, 'no #calm radial gradient')
  const stops = [...grad[1].matchAll(/offset="([\d.]+)"[^>]*stop-opacity="([\d.]+)"/g)].map(m => [Number(m[1]), Number(m[2])])
  assert.equal(stops[0][0], 0)
  assert.ok(stops[0][1] >= 0.6 && stops[0][1] <= 0.85, `center is only ${stops[0][1]} dark`)
  assert.equal(stops.at(-1)[1], 0)
  assert.match(scene, /preserveAspectRatio="xMidYMid slice"/)
})

test('the rain is dimmed so messages stand out', () => {
  assert.ok(RAIN_DIM >= 0.6 && RAIN_DIM <= 0.9, `RAIN_DIM is ${RAIN_DIM}`)
  const texts = scene.match(/<text\b[^>]*>/g) ?? []
  const alphas = texts.map(t => Number(t.match(/fill-opacity="([\d.]+)"/)?.[1] ?? 1))
  assert.ok(alphas.length > 0)
  assert.ok(Math.max(...alphas) <= 0.9, `brightest run is ${Math.max(...alphas)}`)
  assert.ok(Math.max(...alphas) >= 0.6, 'the rain is too faint to read')
  assert.doesNotMatch(scene, /\.h\{[^}]*stroke/)
})

test('trail fade steps go from bright head to faint tail', () => {
  const steps = ['h', 'n', 'a', 'b', 'c', 'd'].map(k => FADE[k])
  assert.equal(steps[0], 1)
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] < steps[i - 1] && steps[i] > 0, `FADE step ${i} is ${steps[i]}`)
})

test('rain behind the chat is visible but stays under the messages', () => {
  const grad = scene.match(/<radialGradient id="calm"[^>]*>(.*?)<\/radialGradient>/)[1]
  const stops = [...grad.matchAll(/stop-opacity="([\d.]+)"/g)].map(m => Number(m[1]))
  for (let i = 1; i < stops.length; i++) assert.ok(stops[i] <= stops[i - 1], 'vignette must lighten outward')
  const alphas = (scene.match(/<text\b[^>]*>/g) ?? []).map(t => Number(t.match(/fill-opacity="([\d.]+)"/)[1]))
  const center = Math.max(...alphas) * (1 - stops[0])
  assert.ok(center >= 0.12 && center <= 0.3, `brightest glyph at the center shows at ${center.toFixed(3)}`)
})
