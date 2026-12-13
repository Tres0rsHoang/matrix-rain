import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildScene, buildTheme, COLORS } from './build-theme.mjs'

const T3_COLOR_ROLES = [
  'canvas', 'chrome', 'toolbar', 'toolbarForeground', 'toolbarBorder', 'toolbarControl', 'toolbarControlForeground',
  'toolbarControlHover', 'surface', 'surfaceRaised', 'surfaceOverlay', 'text', 'textMuted', 'border', 'input', 'focus',
  'accent', 'accentForeground', 'secondary', 'secondaryForeground', 'muted', 'mutedForeground', 'placeholder',
  'secondaryLabel', 'iconMuted', 'error', 'errorForeground', 'errorSurface', 'warning', 'warningForeground',
  'warningSurface', 'update', 'updateForeground', 'updateSurface', 'accentSurface', 'accentSurfaceForeground',
  'messageSurface', 'messageForeground', 'messageAction', 'messageActionForeground', 'messageActionHover',
  'codeBackground', 'codeForeground', 'searchMatchBackground', 'searchMatchForeground', 'searchMatchActiveBackground',
  'searchMatchActiveForeground', 'sidebar', 'sidebarForeground', 'sidebarMutedForeground', 'sidebarControlSurface',
  'sidebarRowHover', 'sidebarRowActive', 'sidebarRowSelected', 'sidebarBorder', 'terminalBackground',
  'terminalForeground', 'terminalCursor', 'terminalSelection', 'terminalScrollbar', 'terminalScrollbarHover',
]

test('theme CSS stays under the T3 Code limit', () => {
  assert.ok(buildTheme().css.length <= 100000)
})

test('chat text uses JetBrains Mono', () => {
  const rule = buildTheme().css.split('\n').find(line => line.startsWith('.chat-markdown,'))
  assert.ok(rule, 'no chat font rule')
  for (const selector of ['.chat-markdown *', '.composer-tiptap *', '[data-user-message-bubble] *']) assert.ok(rule.includes(selector), selector)
  assert.match(rule, /font-family:'JetBrains Mono'[^;]*!important/)
})

test('theme CSS loads no external files', () => {
  const { css } = buildTheme()
  assert.doesNotMatch(css, /@import/)
  for (const match of css.matchAll(/url\(\s*["']?([^"')]+)/g)) {
    assert.ok(match[1].startsWith('data:') || match[1].startsWith('#'), `external url: ${match[1].slice(0, 40)}`)
  }
})

test('the theme fills every T3 Code color role', () => {
  for (const role of T3_COLOR_ROLES) assert.ok(role in COLORS, `missing role ${role}`)
})

test('the CSS carries the same scene as the desktop plugin', () => {
  const match = buildTheme().css.match(/data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)/)
  assert.ok(match)
  assert.equal(Buffer.from(match[1], 'base64').toString('utf8'), buildScene())
})

test('every color is a known role with a hex value', () => {
  for (const [role, value] of Object.entries(COLORS)) {
    assert.ok(T3_COLOR_ROLES.includes(role), `unknown role ${role}`)
    assert.match(value, /^#[0-9a-f]{6}$/i, `${role} is not hex`)
  }
})

test('scene is deterministic and well formed', () => {
  const scene = buildScene()
  assert.equal(scene, buildScene())
  assert.ok(scene.startsWith('<svg') && scene.endsWith('</svg>'))
  assert.match(scene, /prefers-reduced-motion/)
  const textBodies = [...scene.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1])
  assert.ok(textBodies.length > 0)
  for (const body of textBodies) assert.doesNotMatch(body, /[<>&]/)
})

test('theme has the shape t3_theme_set expects', () => {
  const theme = buildTheme()
  assert.equal(theme.appearance, 'dark')
  assert.equal(typeof theme.name, 'string')
  assert.equal(theme.accent, COLORS.accent)
  assert.equal(theme.canvas, COLORS.canvas)
  assert.equal(theme.version, 1)
  assert.equal(theme.colors, COLORS)
})

test('the dark overlay over the rain is light enough to see the glyphs', () => {
  const alphas = [...buildTheme().css.matchAll(/linear-gradient\(rgba\(11,7,9,([\d.]+)\),rgba\(11,7,9,([\d.]+)\)\)/g)].flatMap(m => [Number(m[1]), Number(m[2])])
  assert.ok(alphas.length > 0, 'no overlay found')
  for (const a of alphas) assert.ok(a >= 0.15 && a <= 0.45, `overlay alpha is ${a}`)
})

test('the assistant panel draws a border along both chamfered corners', () => {
  const rule = buildTheme().css.split('\n').find(line => line.startsWith('[data-message-role="assistant"] .chat-markdown{'))
  assert.match(rule, /clip-path:polygon\(12px 0,/)
  assert.match(rule, /linear-gradient\(to bottom right,transparent 50%,#ff3355 50%,#ff3355 calc\(50% \+ 2px\),transparent calc\(50% \+ 2px\)\) top left\/12px 12px no-repeat border-box/)
  assert.match(rule, /linear-gradient\(to top left,transparent 50%,#5a1d2a 50%,#5a1d2a calc\(50% \+ 1px\),transparent calc\(50% \+ 1px\)\) bottom right\/12px 12px no-repeat border-box/)
})

test('assistant text is 16px with room between lines', () => {
  const rule = buildTheme().css.split('\n').find(line => line.startsWith('.chat-markdown{'))
  assert.match(rule, /font-size:16px;line-height:25px/)
})
