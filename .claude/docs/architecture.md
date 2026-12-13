# matrix-rain architecture

The look is called **Matrix Ronin**: a ninja × hacker theme in red, black and phosphor green. The plugin keeps its `matrix-rain` name so existing installs keep working.

## Plugin loading flow

```
claude plugin install
  └─ .claude-plugin/plugin.json          (plugin declaration)
       └─ hooks/hooks.json               { "modules": ["./register.tsx"] }
            └─ hooks/register.tsx        export register(on)
                 ├─ imports hooks/scene.js → SCENE = buildScene()
                 ├─ on('session.start')  → $.theme.set(...)
                 └─ on('ui.render', Backdrop) → <Svg source={SCENE} />

t3code/build-theme.mjs
  └─ imports hooks/scene.js → base64 data: URI in the theme CSS
```

`hooks/scene.js` is plain ESM with no Node or DOM use, so the hooks module and the Node build script share one scene and cannot drift apart. `hooks/scene.d.ts` types it for `register.tsx`.

## `register.tsx`

### 1. Palette
`makeColors()` builds a dark-only theme: accent `#ff3355` (blade red), danger `#ff5a3c` (ember), success `#3dff8a` (phosphor green), warning `#f0b429` (brass), pro `#38d9ff` (neon cyan); surfaces `#0b0709`–`#1e1316` (red-tinted sumi ink); text `#f3e9dc` / `#d2c3b3` / `#a08f84` (washi bone). If the helper reports a "Desktop won't paint" problem, the plugin shows it as a toast. The remaining `problems` lines are minor border and track contrast notes under the design system's own bar; they still paint.

### 2. Message style (`STYLE`)
- `AssistantMessage`: an ink panel drawn as a 9-slice vector (`chamferLeft`): a `#5a1d2a` edge, a chamfered top-left and bottom-right corner, and a small red notch at the top-left cut.
- `UserMessage`: the mirror (`chamferRight`): a crimson edge, cuts at the top-right and bottom-left, a bone notch, and a soft red glow.
- `backgroundColor` matches each panel's middle, so the app can fall back to it if contrast requires.
- Code font for text, headings in `#ff5c74`, tool rows in `#ff8a9c`.

### 3. Sound (`SOUND`)
- Ambience: pink-noise wind (lowpass sweeping 350→900 Hz), a D2/A2 sine drone, bell notes scattered over the *in* scale (D Eb G A Bb D), faint high square blips; reverb 0.5.
- Cues: `send` a band-passed noise sweep plus a bell (a sword leaving its scabbard), `tool` a short D6 blip, `done` a D–G–A–D bell run, `ask` A→Eb, `error` Eb→D, `compact` a brown-noise taiko hit with a falling D2, `click` one bell note of the scale by position.

### 4. Handlers
- **`session.start`**: `$.theme.set({ ...BASE, style, sound })`; on refusal, logs and falls back to `BASE` (colors + backdrop). If the theme is not drawn, shows the reason in the status.
- **`ui.render` for `Backdrop`**: only on `desktop`/`mobile`; returns `<Svg source={SCENE} />`.

`BASE` forces dark and sets `backdrop.glass` to `blur: 0`, tint `#070305`, opacity `0.35`.

## `scene.js`

A 1600×1000 SVG, `preserveAspectRatio="xMidYMid slice"`: centered, so the vignette stays behind the chat. The backdrop is kept deliberately plain so the chat stands out. Layers, back to front:

1. **Ground** `#0b0609`.
2. **Rain**: columns `COL = 36` wide, glyphs `STEP = 26` apart, size 16–25 px, depth from `hash()` (size, brightness, speed), 1–2 trails per column, fade classes `h`, `n`, `a`–`d`, one `<text>` per class per column with x/y lists, a copy one screen above to hide the loop seam. Bold JetBrains Mono (Menlo and Hiragino Sans as fallbacks). `GREEN_SHARE` (30%) of columns carry class `g` and fall green. Every run's `fill-opacity` is scaled by `RAIN_DIM` (0.75); trail heads are a pale tint with no glow stroke.
3. **Vignette**: a full-screen rect filled with the radial gradient `#calm`, ink at 72% in the middle (45% at mid-radius) fading to clear at the edges, so the rain shows mostly at the sides.

Only `.r` animates, and it is listed in the `prefers-reduced-motion` rule.

Until 0.3.0 the scene also held a sun, Fuji, a ninja silhouette, petals, a katana slash, a watermark and a hanko seal; 0.4.0 removed them to keep the chat readable.

A fixed LCG seed (`20261202`) makes every session draw the same scene.

## Design decisions

| Decision | Reason |
| --- | --- |
| CSS animation instead of a shader | A shader waits for the GPU to start, so the backdrop stands still for a few seconds when a session opens. |
| `fill-opacity` instead of `opacity` | `opacity` on a group forces an offscreen paint and blend every frame: measured 30 FPS against 60. |
| Glyphs of one class merged into one `<text>` | The app drops a scene whose markup is too long; fewer nodes are also cheaper to lay out. |
| `COL` 36, rain dimmed by `RAIN_DIM` under a central vignette | Keeps the Matrix feel at the edges while the chat area stays calm; the scene is about 38,000 characters. |
| Chat font is the generic `code` in the desktop app | A look's `style` takes only generic fonts; JetBrains Mono is set by name only in the scene and in T3 Code CSS. |
| One scene module for both targets | The plugin and the T3 Code port used to carry copies that had to be kept in step by hand. |
| T3 Code cut corners drawn with corner gradients (`cutEdge`) | `clip-path` cuts the CSS border away at the chamfers; a 12px diagonal-line gradient at the top-left (`#ff3355`, 2px) and bottom-right (`#5a1d2a`, 1px) closes the outline. |
| `glass.blur: 0` | Re-blurring a moving backdrop under every panel each frame is costly. |
| Fixed seed | A stable look, identical across sessions. |

## Risks

| Risk | Likelihood | Impact | Covered by |
| --- | --- | --- | --- |
| The scene grows past what desktop rewrites and keeps (131,072 after rewriting) | Medium, with every new layer | Backdrop goes blank, no error | `test/scene.test.mjs` caps raw markup at 55,000 |
| A new animation keeps moving under Reduce Motion | Medium | Accessibility | Test checks every animated class is in the reduced-motion rule |
| `opacity` creeps back in and halves the frame rate | Low | Stutter | Test bans `opacity` outside `fill-`/`stop-opacity` |
| Hiragino Sans is missing (Windows, Android) | Medium | Kanji fall back to another CJK font; layout still holds | Generic `monospace` fallback |
| The mobile app draws the scene still | Low | The rain rests in place | Every part has a finished resting look |
| The vignette is off-center on an unusual layout (wide sidebar) | Low | Rain shows a little more behind the chat | Rain is dimmed everywhere, not only at the edges |
| Message text over the chamfer drawing drops under 3:1 | Low | The app draws that rule in its own colors | `backgroundColor` matches each panel's middle |
| `make-colors.js` updates and a surface or role trips "Desktop won't paint" | Low per update | Whole theme ignored | Toast at `session.start`; rerun `makeColors` after copying a new helper |
| T3 Code CSS passes 100,000 characters | Low | Build fails loudly | Build guard and `t3code/build-theme.test.mjs` |
