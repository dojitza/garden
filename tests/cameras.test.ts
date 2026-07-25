import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'

import {
  VIEW_MODES,
  createCameraState,
  getMovementBasis,
  nextViewMode,
} from '../src/core/cameras.ts'
import type { ViewMode } from '../src/core/types.ts'
import { createPlayerState } from '../src/core/world.ts'

const OPTIONS = { width: 96, height: 64 }

describe('garden cameras', () => {
  it('offers overhead, isometric, and perspective views', () => {
    expect(VIEW_MODES).toEqual(['overhead', 'isometric', 'perspective'])
  })

  it('cycles through every view and returns to the start', () => {
    const visited: ViewMode[] = []
    let mode: ViewMode = 'overhead'

    for (let step = 0; step < VIEW_MODES.length; step += 1) {
      visited.push(mode)
      mode = nextViewMode(mode)
    }

    expect(visited).toEqual(VIEW_MODES)
    expect(mode).toBe('overhead')
  })

  it('builds a distinct projection for each view', () => {
    const player = createPlayerState()
    const matrices = VIEW_MODES.map((mode) =>
      createCameraState(mode, player, OPTIONS)
        .viewMatrix.toArray()
        .map((value) => value.toFixed(3))
        .join(),
    )

    expect(new Set(matrices).size).toBe(VIEW_MODES.length)
  })

  it('places the isometric camera above and diagonal to the player', () => {
    const player = createPlayerState()
    const camera = createCameraState('isometric', player, OPTIONS)
    const offset = camera.position.clone().sub(player.position)

    expect(offset.y).toBeGreaterThan(4)
    expect(offset.x).toBeGreaterThan(4)
    expect(offset.z).toBeGreaterThan(4)
    expect(offset.x).toBeCloseTo(offset.z, 5)
  })

  it.each(VIEW_MODES)('keeps %s movement relative to its camera', (mode) => {
    const { forward, right } = getMovementBasis(mode)

    expect(forward.y).toBe(0)
    expect(right.y).toBe(0)
    expect(forward.length()).toBeCloseTo(1)
    expect(right.length()).toBeCloseTo(1)
    expect(forward.dot(right)).toBeCloseTo(0)
    expect(new Vector3().crossVectors(forward, right).y).toBeLessThan(0)
  })

  it('walks away from the isometric camera when moving forward', () => {
    const player = createPlayerState()
    const camera = createCameraState('isometric', player, OPTIONS)
    const { forward } = getMovementBasis('isometric')
    const toCamera = camera.position.clone().sub(player.position).setY(0)

    expect(forward.dot(toCamera)).toBeLessThan(0)
  })
})
