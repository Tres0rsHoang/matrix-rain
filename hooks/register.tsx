import type { Register, ThemeMessageRule, ThemeSetArgs, ThemeSound } from 'claude-code'

type Hex = `#${string}`

import { makeColors } from './make-colors.js'
import { buildScene } from './scene.js'

const { theme, problems } = makeColors({
  label: 'Matrix Ronin',
  only: 'dark',
  roles: { accent: '#ff3355', danger: '#ff5a3c', success: '#3dff8a', warning: '#f0b429', pro: '#38d9ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0709',
        'surface-1': '#120b0d',
        'surface-2': '#1a1013',
        'surface-3': '#1e1316',
        'text-primary': '#f3e9dc',
        'text-secondary': '#d2c3b3',
        'text-muted': '#a08f84',
      },
    },
    git: { added: '#3dff8a', removed: '#ff3355', modified: '#f0b429' },
  },
})

const SCENE = buildScene()

const BLADE: Hex = '#ff3355'
const INK_PANEL: Hex = '#0f090b'
const USER_PANEL: Hex = '#1c0b10'

const chamferLeft = (edge: Hex, inner: Hex): ThemeMessageRule['fill'] => ({
  vector: {
    viewBox: 96,
    slice: 18,
    paths: [
      { d: 'M14 0H96V82L82 96H0V14Z', color: edge },
      { d: 'M1 14.4L14.4 1H95V81.6L81.6 95H1Z', color: inner },
      { d: 'M0 9L9 0H12L0 12Z', color: BLADE },
    ],
  },
})

const chamferRight = (edge: Hex, inner: Hex): ThemeMessageRule['fill'] => ({
  vector: {
    viewBox: 96,
    slice: 18,
    paths: [
      { d: 'M0 0H82L96 14V96H14L0 82Z', color: edge },
      { d: 'M1 1H81.6L95 14.4V95H14.4L1 81.6Z', color: inner },
      { d: 'M84 0H87L96 9V12Z', color: '#fff1f3' },
    ],
  },
})

const STYLE: ThemeSetArgs['style'] = {
  Text: { fontFamily: ['code'], fontSize: 14, lineHeight: 22 },
  Heading: { fontFamily: ['code'], color: '#ff5c74', fontWeight: 'bold', letterSpacing: 1 },
  UserMessage: {
    fontFamily: ['code'],
    color: '#fff1f3',
    backgroundColor: USER_PANEL,
    fill: chamferRight(BLADE, USER_PANEL),
    padding: 14,
    shadow: { x: 0, y: 0, blur: 14, color: '#ff335540' },
  },
  AssistantMessage: {
    color: '#f3e9dc',
    backgroundColor: INK_PANEL,
    fill: chamferLeft('#5a1d2a', INK_PANEL),
    padding: 16,
  },
  ToolUse: { color: '#ff8a9c', fontFamily: ['code'], backgroundColor: '#120b0d', borderColor: '#3a1820', borderWidth: 1, radius: 2, paddingX: 8 },
}

const IN_SCALE = ['D5', 'Eb5', 'G5', 'A5', 'Bb5', 'D6']

const SOUND: ThemeSound = {
  ambience: {
    reverb: 0.5,
    layers: [
      { wave: 'pink', drone: true, gain: 0.04, filter: { type: 'lowpass', hz: 350, to: 900 } },
      { wave: 'sine', notes: ['D2', 'A2'], drone: true, gain: 0.04 },
      { wave: 'bell', notes: IN_SCALE, scatter: 0.18, gain: 0.035, release: 2.5 },
      { wave: 'square', notes: ['C7', 'E7', 'G7'], scatter: 0.25, gain: 0.008, release: 0.05 },
    ],
  },
  cues: {
    send: {
      layers: [
        { wave: 'white', gain: 0.06, attack: 0.01, release: 0.35, filter: { type: 'bandpass', hz: 2500, to: 9000 } },
        { wave: 'bell', notes: ['A6'], gain: 0.05, release: 0.8 },
      ],
    },
    tool: { layers: [{ wave: 'square', notes: ['D6'], gain: 0.025, release: 0.05 }] },
    done: { layers: [{ wave: 'bell', notes: ['D5', 'G5', 'A5', 'D6'], step: 0.09, gain: 0.08, release: 1.2 }] },
    ask: { layers: [{ wave: 'bell', notes: ['A5', 'Eb6'], step: 0.12, gain: 0.06 }] },
    error: { layers: [{ wave: 'triangle', notes: ['Eb4', 'D4'], step: 0.12, gain: 0.08 }] },
    compact: {
      layers: [
        { wave: 'brown', gain: 0.12, attack: 0.005, release: 0.5, filter: { type: 'lowpass', hz: 200 } },
        { wave: 'sine', notes: ['D2'], glide: -5, gain: 0.1, release: 0.5 },
      ],
    },
    click: { layers: [{ wave: 'bell', notes: IN_SCALE, gain: 0.05, release: 1 }] },
  },
}

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'matrix-ronin', glass: { blur: 0, tint: '#070305', opacity: 0.35 } },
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

    return <Svg source={SCENE} alt="Red and green code rain on dark ink, darker behind the chat" />
  })
}
