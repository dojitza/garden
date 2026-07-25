import { describe, expect, it } from 'vitest'

import { createCameraState, VIEW_MODES } from '../src/core/cameras.ts'
import { SKY_TOP } from '../src/core/palette.ts'
import { renderPixelFrame } from '../src/core/render/pixelRenderer.ts'
import type { PixelFrame, ViewMode } from '../src/core/types.ts'
import {
  createPlayerState,
  createScene,
  createWorld,
} from '../src/core/world.ts'

const OPTIONS = { width: 96, height: 64 }

function frameFor(mode: ViewMode): PixelFrame {
  const world = createWorld()
  const player = createPlayerState()
  return renderPixelFrame(
    createScene(world, player),
    world,
    createCameraState(mode, player, OPTIONS),
    OPTIONS,
  )
}

function pixelAt(
  frame: PixelFrame,
  x: number,
  y: number,
): [number, number, number] {
  const offset = (y * frame.width + x) * 4
  return [
    frame.pixels[offset],
    frame.pixels[offset + 1],
    frame.pixels[offset + 2],
  ]
}

function uniqueColors(frame: PixelFrame): Set<string> {
  const colors = new Set<string>()
  for (let index = 0; index < frame.width * frame.height; index += 1) {
    const offset = index * 4
    colors.add(
      `${frame.pixels[offset]},${frame.pixels[offset + 1]},${frame.pixels[offset + 2]}`,
    )
  }
  return colors
}

describe('pixel renderer', () => {
  it.each(VIEW_MODES)('renders deterministic opaque %s frames', (mode) => {
    const first = frameFor(mode)
    const second = frameFor(mode)

    expect(first.width).toBe(OPTIONS.width)
    expect(first.height).toBe(OPTIONS.height)
    expect(first.pixels).toHaveLength(OPTIONS.width * OPTIONS.height * 4)
    expect(Array.from(second.pixels)).toEqual(Array.from(first.pixels))

    for (let index = 3; index < first.pixels.length; index += 4) {
      expect(first.pixels[index]).toBe(255)
    }
  })

  it('draws a different image in every view', () => {
    const images = VIEW_MODES.map((mode) => frameFor(mode).pixels.join())

    expect(new Set(images).size).toBe(VIEW_MODES.length)
  })

  it('keeps a limited palette so the art reads as flat pixel shading', () => {
    const colors = uniqueColors(frameFor('perspective'))
    expect(colors.size).toBeGreaterThan(8)
    expect(colors.size).toBeLessThan(220)
  })

  it('shows sky above and garden ground below in the perspective view', () => {
    const frame = frameFor('perspective')
    const sky = pixelAt(frame, Math.floor(frame.width / 2), 1)
    const ground = pixelAt(frame, Math.floor(frame.width / 2), frame.height - 2)

    expect(Math.abs(sky[2] - SKY_TOP[2])).toBeLessThan(70)
    expect(sky[2]).toBeGreaterThan(sky[0])
    expect(ground[1]).toBeGreaterThan(ground[2])
  })

  it('fills the overhead view with the garden rather than sky', () => {
    const frame = frameFor('overhead')
    let greenish = 0

    for (let index = 0; index < frame.width * frame.height; index += 1) {
      const offset = index * 4
      if (frame.pixels[offset + 1] > frame.pixels[offset + 2]) greenish += 1
    }

    expect(greenish / (frame.width * frame.height)).toBeGreaterThan(0.8)
  })

  it('draws darker outline pixels around silhouettes', () => {
    const frame = frameFor('perspective')
    let darkest = 255

    for (let index = 0; index < frame.width * frame.height; index += 1) {
      const offset = index * 4
      const luminance =
        frame.pixels[offset] * 0.3 +
        frame.pixels[offset + 1] * 0.6 +
        frame.pixels[offset + 2] * 0.1
      darkest = Math.min(darkest, luminance)
    }

    expect(darkest).toBeLessThan(70)
  })

  it('produces different images per camera without moving the player', () => {
    const world = createWorld()
    const player = createPlayerState()
    const scene = createScene(world, player)
    const overhead = renderPixelFrame(
      scene,
      world,
      createCameraState('overhead', player, OPTIONS),
      OPTIONS,
    )
    const perspective = renderPixelFrame(
      scene,
      world,
      createCameraState('perspective', player, OPTIONS),
      OPTIONS,
    )

    expect(Array.from(overhead.pixels)).not.toEqual(
      Array.from(perspective.pixels),
    )
    expect(player.position.toArray()).toEqual([0, 0, 3.2])
  })
})
