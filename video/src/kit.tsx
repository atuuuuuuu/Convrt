/**
 * vector-video kit: small, reusable pieces for minimal "Apple-style" vector product films in Remotion.
 *
 * Rules the pieces follow:
 * - One idea per scene, 2-5 s each. A new beat (word, card, number) every 1-1.5 s.
 * - Entrances are fade + rise + blur-in. Exits are blur + fade + slight scale-down.
 * - Everything is sized with `u` (1 u = 1 px at a 1080 px short side), so one composition renders
 *   16:9, 1:1 and 9:16 without changes. Use `useLayout()` to stack instead of row on tall frames.
 */
import {
  type ComponentType,
  type CSSProperties,
  createContext,
  type ReactNode,
  useContext,
} from 'react'
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'

export type Theme = {
  bg: string
  /** Optional second background colour for a soft radial wash. */
  bg2?: string
  surface: string
  sunk: string
  fg: string
  /** Text colour on `surface` (cards, chips, keycaps). Defaults to `fg`; set it on dark themes
   *  whose cards are light, or the text disappears. */
  ink?: string
  muted: string
  line: string
  accent: string
  accentSoft: string
  /** Second accent for small highlights. */
  warm: string
  display: string
  sans: string
  mono: string
  /** Card shadow. Dark themes want a darker, larger one. */
  shadow?: string
}

const ThemeCtx = createContext<Theme | null>(null)
export const ThemeProvider = ThemeCtx.Provider
export function useTheme(): Theme {
  const t = useContext(ThemeCtx)
  if (!t) throw new Error('Wrap the film in <ThemeProvider value={theme}>')
  return t
}

export const OUT = Easing.bezier(0.16, 1, 0.3, 1)
export const INOUT = Easing.bezier(0.65, 0, 0.35, 1)

/** Scale unit: 1 at a 1080 px short side. */
export function useU() {
  const { width, height } = useVideoConfig()
  return Math.min(width, height) / 1080
}

/** 'wide' (16:9 and wider), 'square', or 'tall' (9:16). Use it to switch row/column layouts. */
export function useLayout(): 'wide' | 'square' | 'tall' {
  const { width, height } = useVideoConfig()
  const r = width / height
  return r > 1.2 ? 'wide' : r < 0.8 ? 'tall' : 'square'
}

/** 0 → 1 between frames a and b, clamped. */
export function ramp(frame: number, a: number, b: number, easing = OUT) {
  return interpolate(frame, [a, b], [0, 1], {
    easing,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
}

/** Fade + rise + blur-in. Spread into a style. */
export function enter(frame: number, at: number, dur = 18, rise = 24): CSSProperties {
  const t = ramp(frame, at, at + dur)
  return {
    opacity: t,
    transform: `translateY(${(1 - t) * rise}px)`,
    filter: t < 1 ? `blur(${(1 - t) * 10}px)` : undefined,
  }
}

/** Pop in with a spring (for icons, chips, keycaps). */
export function usePop(at: number, damping = 13) {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  return spring({ frame: f - at, fps, config: { damping, mass: 0.7 } })
}

/** Background for the whole film. Put it first, outside the scenes. */
export function Backdrop() {
  const t = useTheme()
  return (
    <AbsoluteFill
      style={{
        background: t.bg2 ? `radial-gradient(120% 90% at 50% 40%, ${t.bg2} 0%, ${t.bg} 70%)` : t.bg,
      }}
    />
  )
}

/** A scene: fades in at the start, blurs out at the end. Content is centred in a column. */
export function Scene({
  len,
  children,
  gap = 0,
}: {
  len: number
  children: ReactNode
  gap?: number
}) {
  const f = useCurrentFrame()
  const inT = ramp(f, 0, 12)
  const outT = ramp(f, len - 14, len, INOUT)
  return (
    <AbsoluteFill
      style={{
        opacity: inT * (1 - outT),
        filter: outT > 0 ? `blur(${outT * 12}px)` : undefined,
        transform: `scale(${1 - outT * 0.03})`,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap,
      }}
    >
      {children}
    </AbsoluteFill>
  )
}

/**
 * Run scenes back to back. Each entry is [length in frames, scene component]; the component gets
 * its length as `len`. `total(list)` gives the composition length:
 * `export const DURATION = total(SCENES)`.
 */
export type SceneList = [number, ComponentType<{ len: number }>][]
export function total(list: SceneList) {
  return list.reduce((n, [len]) => n + len, 0)
}
export function Timeline({ scenes }: { scenes: SceneList }) {
  let at = 0
  return (
    <>
      {scenes.map(([len, SceneComponent], i) => {
        const from = at
        at += len
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: scenes are a fixed list
          <Sequence key={i} from={from} durationInFrames={len}>
            <SceneComponent len={len} />
          </Sequence>
        )
      })}
    </>
  )
}

/** Big headline built word by word. `accent` lists word indexes to colour with the accent. */
export function Words({
  text,
  at = 6,
  step = 6,
  size = 140,
  accent = [],
  color,
  weight = 650,
}: {
  text: string
  at?: number
  step?: number
  size?: number
  accent?: number[]
  color?: string
  weight?: number
}) {
  const f = useCurrentFrame()
  const t = useTheme()
  const u = useU()
  const { width } = useVideoConfig()
  const words = text.split(' ')
  // Lines wrap balanced (no orphan word). Only shrink when the longest single word can't fit.
  // 0.6 em is a safe average glyph width for grotesque display faces.
  let px = size * u
  const longest = Math.max(...words.map((w) => w.length))
  if (longest * 0.6 * px > width * 0.88) px = (width * 0.88) / (longest * 0.6)
  return (
    <div
      style={{
        fontFamily: t.display,
        fontWeight: weight,
        fontSize: px,
        letterSpacing: -px * 0.035,
        lineHeight: 1.08,
        maxWidth: '88%',
        textAlign: 'center',
        textWrap: 'balance',
      }}
    >
      {words.flatMap((w, i) => [
        i > 0 ? ' ' : null,
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: words can repeat
          key={i}
          style={{
            ...enter(f, at + i * step, 20, px * 0.35),
            display: 'inline-block',
            color: accent.includes(i) ? t.accent : (color ?? t.fg),
          }}
        >
          {w}
        </span>,
      ])}
    </div>
  )
}

/** Smaller line under a headline. */
export function Sub({
  children,
  at = 20,
  size = 40,
}: {
  children: ReactNode
  at?: number
  size?: number
}) {
  const f = useCurrentFrame()
  const t = useTheme()
  const u = useU()
  return (
    <div
      style={{
        ...enter(f, at),
        fontFamily: t.sans,
        fontSize: size * u,
        fontWeight: 500,
        color: t.muted,
        textAlign: 'center',
        maxWidth: '84%',
        lineHeight: 1.3,
      }}
    >
      {children}
    </div>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  const t = useTheme()
  const u = useU()
  return (
    <div
      style={{
        background: t.surface,
        borderRadius: 28 * u,
        border: `${Math.max(1, u)}px solid ${t.line}`,
        boxShadow:
          t.shadow ?? '0 30px 80px -30px rgba(10,20,30,0.28), 0 2px 8px rgba(10,20,30,0.05)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

/** 24×24 stroke icon (Lucide-style paths as children). */
export function Icon({
  children,
  size,
  color,
  sw = 2,
}: {
  children: ReactNode
  size: number
  color?: string
  sw?: number
}) {
  const t = useTheme()
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color ?? t.fg}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  )
}

/** A keyboard key that pops in at `at`, presses down at `press` and lifts at `release`. */
export function Keycap({
  label,
  at,
  press,
  release = 1e9,
  w = 150,
}: {
  label: ReactNode
  at: number
  press: number
  release?: number
  w?: number
}) {
  const f = useCurrentFrame()
  const t = useTheme()
  const u = useU()
  const pop = usePop(at)
  const down = f >= press && f < release
  return (
    <div
      style={{
        width: w * u,
        height: 110 * u,
        borderRadius: 22 * u,
        background: down ? t.accent : t.surface,
        color: down ? '#fff' : (t.ink ?? t.fg),
        border: `${2 * u}px solid ${down ? t.accent : t.line}`,
        boxShadow: down
          ? `0 ${2 * u}px 0 ${t.line}`
          : `0 ${8 * u}px 0 ${t.line}, 0 ${20 * u}px ${40 * u}px -${16 * u}px rgba(0,0,0,0.35)`,
        transform: `translateY(${down ? 6 * u : 0}px) scale(${pop})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10 * u,
        fontFamily: t.sans,
        fontWeight: 600,
        fontSize: 36 * u,
      }}
    >
      {label}
    </div>
  )
}

/** Count up from 0 to `to` between frames a and b, with thousands separators. */
export function Counter({
  to,
  a,
  b,
  suffix = '',
}: {
  to: number
  a: number
  b: number
  suffix?: string
}) {
  const f = useCurrentFrame()
  const v = Math.round(to * ramp(f, a, b, INOUT))
  return (
    <span style={{ fontVariantNumeric: 'tabular-nums' }}>
      {v.toLocaleString('en-US')}
      {suffix}
    </span>
  )
}

/** Small rounded label. */
export function Chip({
  children,
  at,
  active = false,
  size = 34,
}: {
  children: ReactNode
  at: number
  active?: boolean
  size?: number
}) {
  const f = useCurrentFrame()
  const t = useTheme()
  const u = useU()
  return (
    <div
      style={{
        ...enter(f, at, 16, 18),
        padding: `${size * 0.42 * u}px ${size * 0.8 * u}px`,
        borderRadius: 999,
        background: active ? t.accent : t.surface,
        color: active ? '#fff' : (t.ink ?? t.fg),
        border: `${Math.max(1, 1.5 * u)}px solid ${active ? t.accent : t.line}`,
        fontFamily: t.sans,
        fontWeight: 600,
        fontSize: size * u,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </div>
  )
}

/** Mouse pointer arrow, tip at (x, y). Put it inside a positioned parent. */
export function Cursor({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  const u = useU()
  const s = 44 * u * scale
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      style={{ position: 'absolute', left: x - s * 0.17, top: y - s * 0.1, overflow: 'visible' }}
      aria-hidden
    >
      <path
        d="M4 2.5v17.2l4.8-4.6 3.1 7 3-1.3-3-6.9h6.6z"
        fill="#111"
        stroke="#fff"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** End card: logo, name, one line and a URL or install command. */
export function EndCard({
  logo,
  name,
  line,
  url,
}: {
  logo: ReactNode
  name: string
  line: string
  url: string
}) {
  const f = useCurrentFrame()
  const t = useTheme()
  const u = useU()
  const pop = usePop(4, 12)
  return (
    <>
      <div style={{ transform: `scale(${0.6 + pop * 0.4})`, opacity: Math.min(1, pop * 1.5) }}>
        {logo}
      </div>
      <div
        style={{
          ...enter(f, 14),
          marginTop: 34 * u,
          fontFamily: t.display,
          fontWeight: 700,
          fontSize: 120 * u,
          letterSpacing: -4 * u,
          color: t.fg,
          lineHeight: 1,
        }}
      >
        {name}
      </div>
      <div style={{ height: 22 * u }} />
      <Sub at={26} size={42}>
        {line}
      </Sub>
      <div
        style={{
          ...enter(f, 38),
          marginTop: 40 * u,
          fontFamily: t.mono,
          fontSize: 30 * u,
          color: t.accent,
          padding: `${14 * u}px ${26 * u}px`,
          borderRadius: 16 * u,
          background: t.accentSoft,
          whiteSpace: 'nowrap',
        }}
      >
        {url}
      </div>
    </>
  )
}

/**
 * Pins content to a band at the top or bottom of the frame, centred and full width. Use it for
 * captions and keycaps around a centred stage. (A bare `position: absolute` box has no width,
 * so text inside it wraps early.) `offset` is in u from the edge; `tallOffset` replaces it on 9:16.
 */
export function Pin({
  edge,
  offset = 60,
  tallOffset,
  children,
}: {
  edge: 'top' | 'bottom'
  offset?: number
  tallOffset?: number
  children: ReactNode
}) {
  const u = useU()
  const tall = useLayout() === 'tall'
  const o = (tall && tallOffset !== undefined ? tallOffset : offset) * u
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        [edge]: o,
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      {children}
    </div>
  )
}
