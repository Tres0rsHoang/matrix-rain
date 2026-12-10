# matrix-rain architecture

## Plugin loading flow

```
claude plugin install
  └─ .claude-plugin/plugin.json          (plugin declaration)
       └─ hooks/hooks.json               { "modules": ["./register.tsx"] }
            └─ hooks/register.tsx        export register(on)
                 ├─ on('session.start')  → $.theme.set(...)
                 └─ on('ui.render', Backdrop) → <Svg source={SCENE} />
```

## Parts of `register.tsx`

### 1. Palette
`makeColors()` (from `make-colors.js`) builds a dark-only theme from a few seed colors: the `roles` (accent, danger, success, warning, pro), the `surface-0..3` and `text-*` anchors, and the git diff colors. If the helper reports a "Desktop won't paint" problem, the plugin shows it as a toast when a session opens.

### 2. Code rain scene
Built once when the module loads (`SCENE = buildScene()`): a static 1600×1000 SVG string with `preserveAspectRatio="xMidYMid slice"`.

- The screen is split into columns `COL = 32` wide, with glyphs `STEP = 26` apart.
- Each column gets a `depth` from `hash()`: far columns are smaller, dimmer and slower.
- Each column has 1–2 trails (`trail`), 5–13 glyphs long, placed wholly on screen so no cut tail shows when the column wraps.
- Each glyph belongs to a fade class: `h` (trail head, brightest), `n`, then `a`–`d` fading out. `FADE` maps the class to `fill-opacity`, scaled by `depth`.
- `emit()` merges glyphs of the same class into one `<text>` with `x`/`y` lists, to keep the node count low.
- Animation: the `.r` group uses `@keyframes fall` to move down exactly `H` px per loop; a copy placed `H` above fills in from the top, so the seam is invisible.
- A fixed LCG seed (`20261202`) makes every session draw the same rain.
- With Reduce Motion on, the app strips the animation and the columns rest where they are drawn.

### 3. Message style (`STYLE`)
Code font for `Text`, `Heading`, `UserMessage` and `ToolUse`; green borders with small radii; user messages have a `#00ff6633` glow.

### 4. Sound (`SOUND`)
- Ambience: a sine drone on `A1` and scattered high square-wave notes.
- Cues: `send` (E5→A5), `tool` (a short A6), `done` (an A5–C6–E6 arpeggio).
- Plays only after the user turns on the speaker in the session title bar.

### 5. Handlers
- **`session.start`**: calls `$.theme.set({ ...BASE, style, sound })`. If the app refuses, it logs and falls back to `BASE` (colors + backdrop). If the theme is not drawn, it shows the reason in the status.
- **`ui.render` for `Backdrop`**: only on the `desktop`/`mobile` surfaces; returns `<Svg source={SCENE} />`. Other surfaces (the terminal) pass through.

`BASE` forces `overrideColorScheme: 'dark'` and sets `backdrop.glass` to `blur: 0`, tint `#020703`, opacity `0.3`.

## Design decisions

| Decision | Reason |
| --- | --- |
| CSS animation instead of a shader | A shader waits for the GPU to start, so the backdrop stands still for a few seconds when a session opens. |
| `fill-opacity` instead of `opacity` | `opacity` on a group forces an offscreen paint and blend every frame: measured 30 FPS against 60. |
| Glyphs of one class merged into one `<text>` | The app drops a scene whose markup is too long; fewer nodes are also cheaper to lay out. |
| `glass.blur: 0` | Re-blurring a moving backdrop under every panel each frame is costly. |
| Fixed seed | A stable look, identical across sessions. |
