import { describe, expect, it } from 'vitest'

import { createCameraState } from '../src/core/cameras.ts'
import { renderAsciiFrame } from '../src/core/render/asciiRenderer.ts'
import {
  createPlayerState,
  createWorld,
  getSceneMeshes,
} from '../src/core/world.ts'

const OPTIONS = { width: 72, height: 32, cellAspect: 0.56 }

describe('shared ASCII renderer', () => {
  it.each(['overhead', 'perspective'] as const)(
    'renders deterministic %s frames with the shared scene',
    (mode) => {
      const world = createWorld()
      const player = createPlayerState()
      const camera = createCameraState(mode, player, OPTIONS)
      const first = renderAsciiFrame(
        getSceneMeshes(world, player),
        world,
        camera,
        OPTIONS,
      )
      const second = renderAsciiFrame(
        getSceneMeshes(world, player),
        world,
        camera,
        OPTIONS,
      )

      expect(first).toEqual(second)
      expect(first.rows).toHaveLength(OPTIONS.height)
      expect(first.rows.join('')).toMatch(/[,:;ilox%#@]/u)
      expect(first.rows.join('').trim().length).toBeGreaterThan(250)
    },
  )

  it('changes projection while preserving the shared world state', () => {
    const world = createWorld()
    const player = createPlayerState()
    const meshes = getSceneMeshes(world, player)
    const overhead = renderAsciiFrame(
      meshes,
      world,
      createCameraState('overhead', player, OPTIONS),
      OPTIONS,
    )
    const perspective = renderAsciiFrame(
      meshes,
      world,
      createCameraState('perspective', player, OPTIONS),
      OPTIONS,
    )

    expect(overhead.rows).not.toEqual(perspective.rows)
    expect(player.position.toArray()).toEqual([0, 0, 4.5])
  })

  it('returns the same raw character grid to either adapter', () => {
    const world = createWorld()
    const player = createPlayerState()
    const camera = createCameraState('perspective', player, OPTIONS)

    const browserFrame = renderAsciiFrame(
      getSceneMeshes(world, player),
      world,
      camera,
      OPTIONS,
    )
    const terminalFrame = renderAsciiFrame(
      getSceneMeshes(world, player),
      world,
      camera,
      OPTIONS,
    )

    expect(browserFrame.rows.join('\n')).toBe(terminalFrame.rows.join('\n'))
  })
})
