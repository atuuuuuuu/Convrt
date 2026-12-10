import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import { interpolate, useCurrentFrame } from 'remotion'
import {
  Backdrop,
  Chip,
  Cursor,
  EndCard,
  enter,
  INOUT,
  Keycap,
  Pin,
  ramp,
  Scene,
  type SceneList,
  Sub,
  type Theme,
  ThemeProvider,
  Timeline,
  total,
  useLayout,
  usePop,
  useTheme,
  useU,
  Words,
} from './kit'

const theme: Theme = {
  bg: '#07122b',
  bg2: '#13285a',
  surface: '#e8eef8',
  sunk: '#c9d6ec',
  fg: '#ffffff',
  ink: '#13254d',
  muted: '#a9b8d6',
  line: '#24386a',
  accent: '#2f7bff',
  accentSoft: 'rgba(47,123,255,0.16)',
  warm: '#7fb0ff',
  display: '"Inter Variable", sans-serif',
  sans: '"Inter Variable", sans-serif',
  mono: '"JetBrains Mono Variable", monospace',
  shadow: '0 40px 90px -30px rgba(0,0,0,0.7)',
}

/* ------------------------------------------------------------ wheel */

function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)]
  const [x0, y0] = p(r1, a0)
  const [x1, y1] = p(r1, a1)
  const [x2, y2] = p(r0, a1)
  const [x3, y3] = p(r0, a0)
  const large = a1 - a0 > Math.PI ? 1 : 0
  return `M${x0} ${y0}A${r1} ${r1} 0 ${large} 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 ${large} 0 ${x3} ${y3}Z`
}

/** The Convrt wheel: slices around a centre label. `open` 0..1, `hi` highlighted slice index. */
function Wheel({
  labels,
  hi,
  open = 1,
  size,
  title,
  current,
}: {
  labels: string[]
  hi: number
  open?: number
  size: number
  title: string
  current: string
}) {
  const t = useTheme()
  const n = labels.length
  const step = (Math.PI * 2) / n
  const gap = 0.045
  const R = 300
  const r0 = 108
  return (
    <svg
      width={size}
      height={size}
      viewBox="-310 -310 620 620"
      style={{
        transform: `scale(${0.4 + open * 0.6}) rotate(${(1 - open) * -40}deg)`,
        opacity: Math.min(1, open * 1.6),
        overflow: 'visible',
      }}
      aria-hidden
    >
      <circle r={R + 6} fill="#0b1b3a" />
      {labels.map((l, i) => {
        const a0 = (i - 0.5) * step + gap
        const a1 = (i + 0.5) * step - gap
        const mid = i * step
        const on = i === hi
        const rr = (r0 + R) / 2 + 6
        return (
          <g key={l}>
            <path
              d={arc(0, 0, r0 + 12, on ? R + 4 : R - 6, a0, a1)}
              fill={on ? t.accent : t.surface}
              style={on ? { filter: 'drop-shadow(0 0 22px rgba(47,123,255,0.7))' } : undefined}
            />
            <text
              x={rr * Math.sin(mid)}
              y={-rr * Math.cos(mid) + 11}
              textAnchor="middle"
              fontFamily={t.sans}
              fontWeight={650}
              fontSize={n >= 8 ? 25 : 32}
              fill={on ? '#fff' : '#1a2747'}
            >
              {l}
            </text>
          </g>
        )
      })}
      <circle r={r0} fill="#fff" />
      <text
        y={-22}
        textAnchor="middle"
        fontFamily={t.sans}
        fontWeight={700}
        fontSize={20}
        letterSpacing={5}
        fill={t.accent}
      >
        {title.toUpperCase()}
      </text>
      <text
        y={22}
        textAnchor="middle"
        fontFamily={t.sans}
        fontWeight={750}
        fontSize={current.length > 8 ? 30 : 40}
        fill="#1a56d6"
      >
        {current}
      </text>
    </svg>
  )
}

/** A file icon with a name under it. */
function FileIcon({
  name,
  kind,
  color,
  size,
}: {
  name: string
  kind: string
  color: string
  size: number
}) {
  const t = useTheme()
  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: size * 0.1 }}
    >
      <svg width={size} height={size * 1.2} viewBox="0 0 100 120" aria-hidden>
        <path d="M10 4h56l30 30v76a8 8 0 0 1-8 8H10a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z" fill="#fff" />
        <path d="M66 4v22a8 8 0 0 0 8 8h22" fill="#d5def0" />
        <rect x="14" y="70" width="72" height="30" rx="7" fill={color} />
        <text
          x="50"
          y="92"
          textAnchor="middle"
          fontFamily={t.sans}
          fontWeight={800}
          fontSize="19"
          fill="#fff"
        >
          {kind}
        </text>
      </svg>
      <div style={{ fontFamily: t.sans, fontSize: size * 0.17, color: t.muted, fontWeight: 500 }}>
        {name}
      </div>
    </div>
  )
}

const CONVERT = ['JPG', 'PNG', 'TIFF', 'BMP', 'GIF', 'PDF']
const TOOLS = [
  'Compress',
  'Resize',
  'Strip Data',
  'Turn Right',
  'Flip',
  'Crop 1:1',
  'Cut Out',
  'Info',
]
const ACTIONS = [
  'AirDrop',
  'Float',
  'Copy Path',
  'Reveal',
  'Terminal',
  'Copy To…',
  'Move To…',
  'Quick Look',
]

/* ------------------------------------------------------------ scenes */

function Hello({ len }: { len: number }) {
  return (
    <Scene len={len}>
      <Words text="Hold Shift." size={170} accent={[1]} />
      <Words text="Drop. Done." size={170} at={26} color={theme.muted} />
    </Scene>
  )
}

/** The whole gesture: drag a HEIC, hold Shift, wheel opens, drop on JPG, a JPG appears. */
function Demo({ len }: { len: number }) {
  const f = useCurrentFrame()
  const u = useU()
  const lay = useLayout()
  const tall = lay === 'tall'
  // Stage coordinates (px from the centre of the frame).
  const start = tall ? { x: -130 * u, y: 470 * u } : { x: -560 * u, y: 40 * u }
  const mid = { x: 0, y: 0 }
  const target = { x: 30 * u, y: -200 * u } // JPG slice sits at the top
  const sx = 1
  const drag = ramp(f, 14, 50, INOUT)
  const toSlice = ramp(f, 86, 106, INOUT)
  const cx = interpolate(drag, [0, 1], [start.x * sx, mid.x]) + toSlice * (target.x - mid.x)
  const cy = interpolate(drag, [0, 1], [start.y, mid.y]) + toSlice * (target.y - mid.y)
  const open = ramp(f, 62, 80) * (1 - ramp(f, 118, 130, INOUT))
  const dropped = f >= 118
  const result = usePop(130, 12)
  const wheelSize = 680 * u
  const fileSize = 170 * u
  return (
    <Scene len={len}>
      <Pin edge="top" offset={60} tallOffset={260}>
        <Sub at={2} size={52}>
          Drag. Hold <b style={{ color: theme.fg }}>Shift</b>. Drop.
        </Sub>
      </Pin>
      <div style={{ position: 'relative', width: 0, height: 0 }}>
        {/* original file stays where it was */}
        <div
          style={{
            position: 'absolute',
            left: start.x * sx - fileSize / 2,
            top: start.y - fileSize * 0.6,
            opacity: 0.35,
          }}
        >
          <FileIcon name="IMG_2041.HEIC" kind="HEIC" color="#8a5cf6" size={fileSize} />
        </div>
        {/* result appears next to it */}
        <div
          style={{
            position: 'absolute',
            left: start.x * sx - fileSize / 2,
            top: start.y - fileSize * 0.6,
            marginLeft: (tall ? 260 : 200) * u,
            transform: `scale(${result})`,
            opacity: Math.min(1, result * 1.5),
          }}
        >
          <FileIcon name="IMG_2041.jpg" kind="JPG" color={theme.accent} size={fileSize} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: -wheelSize / 2,
            top: -wheelSize / 2,
            pointerEvents: 'none',
          }}
        >
          {open > 0.001 && (
            <Wheel
              labels={CONVERT}
              hi={f > 100 ? 0 : -1}
              open={open}
              size={wheelSize}
              title="Convert"
              current={f > 100 ? 'JPG' : 'HEIC'}
            />
          )}
        </div>
        {/* dragged ghost + cursor */}
        {!dropped && f >= 14 && (
          <div
            style={{
              position: 'absolute',
              left: cx - fileSize * 0.3,
              top: cy - fileSize * 0.3,
              opacity: 0.9 * (1 - open * 0.85),
              transform: 'translate(30%, 40%) scale(0.6) rotate(-6deg)',
              transformOrigin: 'top left',
            }}
          >
            <FileIcon name="" kind="HEIC" color="#8a5cf6" size={fileSize} />
          </div>
        )}
        <Cursor x={f < 14 ? start.x * sx : cx} y={f < 14 ? start.y : cy} />
      </div>
      <Pin edge="bottom" offset={50} tallOffset={130}>
        <Keycap
          at={40}
          press={58}
          release={118}
          w={230}
          label={
            <>
              <span style={{ fontSize: 40 * u }}>⇧</span> shift
            </>
          }
        />
      </Pin>
    </Scene>
  )
}

function ThreeWheels({ len }: { len: number }) {
  const f = useCurrentFrame()
  const u = useU()
  const lay = useLayout()
  const which = f < 46 ? 0 : f < 80 ? 1 : 2
  const wheels = [
    { title: 'Convert', labels: CONVERT, cur: 'JPG', hi: 0 },
    { title: 'Tools', labels: TOOLS, cur: 'Turn Right', hi: 3 },
    { title: 'Actions', labels: ACTIONS, cur: 'AirDrop', hi: 0 },
  ]
  const w = wheels[which]
  const swap = ramp(
    f,
    which === 0 ? 0 : which === 1 ? 46 : 80,
    (which === 0 ? 0 : which === 1 ? 46 : 80) + 16,
  )
  return (
    <Scene len={len} gap={30 * u}>
      <Words text="Three wheels." size={110} accent={[1]} at={2} />
      <div
        style={{
          display: 'flex',
          flexDirection: lay === 'tall' ? 'column' : 'row',
          alignItems: 'center',
          gap: 60 * u,
        }}
      >
        <Wheel
          labels={w.labels}
          hi={w.hi}
          open={0.7 + swap * 0.3}
          size={560 * u}
          title={w.title}
          current={w.cur}
        />
        <div
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 * u }}
        >
          <Keycap at={14} press={44} release={52} w={200} label="⌥ option" />
          <div style={{ display: 'flex', gap: 14 * u }}>
            {wheels.map((x, i) => (
              <Chip key={x.title} at={18 + i * 4} active={i === which} size={30}>
                {x.title}
              </Chip>
            ))}
          </div>
        </div>
      </div>
    </Scene>
  )
}

function Formats({ len }: { len: number }) {
  const u = useU()
  const rows = [
    'HEIC → JPG',
    'MOV → MP4',
    'WAV → MP3',
    'Images → PDF',
    'Merge PDFs',
    'Strip GPS',
    'Cut Out',
    'Resize',
  ]
  return (
    <Scene len={len} gap={50 * u}>
      <Words text="Images. Audio. Video. PDF." size={100} accent={[0, 1, 2, 3]} step={8} />
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 18 * u,
          maxWidth: 1300 * u,
        }}
      >
        {rows.map((r, i) => (
          <Chip key={r} at={30 + i * 5} size={36}>
            {r}
          </Chip>
        ))}
      </div>
    </Scene>
  )
}

function Offline({ len }: { len: number }) {
  const f = useCurrentFrame()
  const u = useU()
  const cut = ramp(f, 30, 46)
  return (
    <Scene len={len} gap={40 * u}>
      <div style={enter(f, 2)}>
        <svg width={200 * u} height={200 * u} viewBox="0 0 24 24" fill="none" aria-hidden>
          <g stroke={theme.muted} strokeWidth="1.6" strokeLinecap="round">
            <path d="M5 12.55a11 11 0 0 1 14.08 0" />
            <path d="M1.42 9a16 16 0 0 1 21.16 0" />
            <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
            <path d="M12 20h.01" />
          </g>
          <path
            d="M3 3l18 18"
            stroke={theme.accent}
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={26}
            strokeDashoffset={26 * (1 - cut)}
          />
        </svg>
      </div>
      <Words text="No network. No account." size={110} accent={[1, 3]} at={12} />
      <Sub at={40}>Results land next to the originals. Nothing is overwritten.</Sub>
    </Scene>
  )
}

function Logo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
      <defs>
        <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b6ad0" />
          <stop offset="1" stopColor="#0b3f97" />
        </linearGradient>
      </defs>
      <rect x="40" y="40" width="432" height="432" rx="100" fill="url(#cg)" />
      <path
        d="M252 268a62 62 0 1 0-32 40c40 0 88-40 140-104"
        stroke="#fff"
        strokeWidth="26"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M316 190h58v58" stroke="#fff" strokeWidth="26" fill="none" strokeLinecap="square" />
    </svg>
  )
}

function End({ len }: { len: number }) {
  const u = useU()
  return (
    <Scene len={len}>
      <EndCard
        logo={<Logo size={230 * u} />}
        name="Convrt"
        line="Free and open source, for macOS."
        url="brew install --cask atuuuuuuu/tap/convrt"
      />
    </Scene>
  )
}

const SCENES: SceneList = [
  [75, Hello],
  [175, Demo],
  [125, ThreeWheels],
  [100, Formats],
  [95, Offline],
  [110, End],
]
export const DURATION = total(SCENES)

export function Convrt() {
  return (
    <ThemeProvider value={theme}>
      <Backdrop />
      <Timeline scenes={SCENES} />
    </ThemeProvider>
  )
}
