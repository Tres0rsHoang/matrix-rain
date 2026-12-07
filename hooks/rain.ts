// Matrix rain on the GPU, built from the still Svg itself: each of the Svg's
// glyph columns slides down at its own speed and wraps at the bottom. At time
// 0 nothing has moved, so the first frame is the Svg exactly.
//
// Keep W, H, COL and the hash in step with register.tsx.
import {
  composer,
  floor,
  int,
  max,
  mix,
  mod,
  picture,
  px,
  scene,
  shader,
  size,
  step,
  time,
  unsigned,
  vec2,
} from 'claude-code/shader'

const W = 1600 // the Svg's viewBox
const H = 1000
const COL = 32 // one glyph column, in viewBox units

function hash(a: number, b: number): number {
  let h = int(int(a) * 374761393 + int(b) * 668265263)
  h = int((h ^ (h >>> 13)) * 1274126177)
  h = int(h ^ (h >>> 16))
  return unsigned(h) / 4294967296
}

export default shader({
  fps: 60,
  passes: [
    picture(p => {
      // The composer sits at the foot of the window: if its bottom edge reads
      // above one half, y already runs down from the top.
      const yDown = step(0.5, composer.y)
      const fromTop = vec2(p.point.x, mix(size.y - p.point.y, p.point.y, yDown))

      // Where the Svg lands on screen under preserveAspectRatio slice.
      const s = max(size.x / W, size.y / H)
      const ox = (size.x - W * s) / 2
      const col = floor((fromTop.x - ox) / (COL * s))

      // Same depth as register.tsx gave the column: far columns fall slower.
      const depth = 0.35 + hash(col, 5) * 0.65
      const speed = (30 + depth * 90) * s // points a second
      const shift = floor((speed * time) / px) * px // whole pixels stay crisp

      const v = mod(fromTop.y - shift, size.y) / size.y
      return scene.sample(vec2(p.uv.x, mix(1 - v, v, yDown)))
    }),
  ],
})
