import { describe, expect, it } from 'vitest'

import { createCameraState } from '../src/core/cameras.ts'
import { frameToHalfBlocks } from '../src/core/render/halfBlock.ts'
import { renderPixelFrame } from '../src/core/render/pixelRenderer.ts'
import type { PixelFrame } from '../src/core/types.ts'
import {
  createPlayerState,
  createScene,
  createWorld,
} from '../src/core/world.ts'

function solidFrame(): PixelFrame {
  const pixels = new Uint8ClampedArray(2 * 2 * 4)
  const colors = [
    [10, 20, 30],
    [10, 20, 30],
    [200, 100, 50],
    [200, 100, 50],
  ]

  colors.forEach((color, index) => {
    pixels.set([color[0], color[1], color[2], 255], index * 4)
  })

  return { width: 2, height: 2, pixels }
}

describe('terminal half-block encoder', () => {
  it('packs two pixel rows into one terminal row', () => {
    const rows = frameToHalfBlocks(solidFrame())

    expect(rows).toHaveLength(1)
    expect(rows[0]).toContain('\u001b[38;2;10;20;30m')
    expect(rows[0]).toContain('\u001b[48;2;200;100;50m')
    expect(rows[0].endsWith('\u001b[0m')).toBe(true)
    expect([...rows[0]].filter((glyph) => glyph === '\u2580')).toHaveLength(2)
  })

  it('only emits an escape when a colour changes along a row', () => {
    const rows = frameToHalfBlocks(solidFrame())
    const escapes = rows[0].split('\u001b[').length - 1

    expect(escapes).toBe(3)
  })

  it('encodes a rendered garden frame at half the pixel height', () => {
    const options = { width: 40, height: 24 }
    const world = createWorld()
    const player = createPlayerState()
    const frame = renderPixelFrame(
      createScene(world, player),
      world,
      createCameraState({ mode: 'perspective', zoom: 1 }, player, options),
      options,
    )
    const rows = frameToHalfBlocks(frame)

    expect(rows).toHaveLength(options.height / 2)
    for (const row of rows) {
      expect([...row].filter((glyph) => glyph === '\u2580')).toHaveLength(
        options.width,
      )
    }
  })
})
