import type { ComponentType } from 'react'
import { Composition } from 'remotion'
import { Convrt, DURATION } from './Convrt'
import { makeSheet } from './Sheet'

const FPS = 30
const SIZES = [
  ['', 1920, 1080],
  ['Square', 1080, 1080],
  ['Vertical', 1080, 1920],
] as const

/**
 * Registers one film in all three sizes (Name, NameSquare, NameVertical) plus contact sheets
 * (NameSheet, NameVerticalSheet) for review.
 */
function film(id: string, component: ComponentType, frames: number) {
  const Sheet = makeSheet(component, frames)
  const sheets = [
    ['Sheet', 1920, 1080],
    ['VerticalSheet', 1080, 1920],
  ] as const
  return [
    ...sheets.map(([suffix, width, height]) => (
      <Composition
        key={id + suffix}
        id={id + suffix}
        component={Sheet}
        defaultProps={{ every: 15 }}
        durationInFrames={frames}
        fps={FPS}
        width={width}
        height={height}
      />
    )),
    ...SIZES.map(([suffix, width, height]) => (
    <Composition
      key={id + suffix}
      id={id + suffix}
      component={component}
      durationInFrames={frames}
      fps={FPS}
      width={width}
      height={height}
    />
  )),
  ]
}

export function Root() {
  return <>{film('Convrt', Convrt, DURATION)}</>
}
