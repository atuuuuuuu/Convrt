import type { ComponentType } from 'react'
import { AbsoluteFill, Freeze, useVideoConfig } from 'remotion'

/**
 * Contact sheet: the film frozen at every `every` frames, tiled into one still, each tile labelled
 * with its frame number. Review a whole film in one image:
 *   npx remotion still src/index.ts <Id>Sheet out/<id>-sheet.png
 */
export function makeSheet(Film: ComponentType, frames: number) {
  return function Sheet({ every = 15 }: { every?: number }) {
    const { width, height } = useVideoConfig()
    const marks: number[] = []
    for (let f = 0; f < frames; f += every) marks.push(f)
    const cols = Math.ceil(Math.sqrt(marks.length))
    const rows = Math.ceil(marks.length / cols)
    const gap = 6
    const tw = (width - gap * (cols + 1)) / cols
    const s = tw / width
    const th = height * s
    return (
      <AbsoluteFill style={{ background: '#777' }}>
        {marks.map((f, i) => (
          <div
            key={f}
            style={{
              position: 'absolute',
              left: gap + (i % cols) * (tw + gap),
              top: gap + Math.floor(i / cols) * (th + gap) + (height - rows * (th + gap) - gap) / 2,
              width: tw,
              height: th,
              overflow: 'hidden',
            }}
          >
            <div style={{ width, height, transform: `scale(${s})`, transformOrigin: 'top left', position: 'relative' }}>
              <Freeze frame={f}>
                <Film />
              </Freeze>
            </div>
            <div
              style={{
                position: 'absolute',
                left: 4,
                top: 4,
                padding: '1px 6px',
                background: 'rgba(0,0,0,0.65)',
                color: '#fff',
                font: `600 ${Math.max(12, tw / 14)}px monospace`,
                borderRadius: 4,
              }}
            >
              {f}
            </div>
          </div>
        ))}
      </AbsoluteFill>
    )
  }
}
