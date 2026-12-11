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

test('theme CSS loads no external files', () => {
  const { css } = buildTheme()
  assert.doesNotMatch(css, /@import/)
  for (const match of css.matchAll(/url\(\s*["']?([^"')]+)/g)) {
    assert.ok(match[1].startsWith('data:') || match[1].startsWith('#'), `external url: ${match[1].slice(0, 40)}`)
  }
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
})
