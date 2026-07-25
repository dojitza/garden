import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'

import {
  VIEW_MODES,
  ZOOM_LEVELS,
  createCameraState,
  getFacingDirection,
  getMovementBasis,
  isFirstPerson,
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
      createCameraState({ mode, zoom: 1 }, player, OPTIONS)
        .viewMatrix.toArray()
        .map((value) => value.toFixed(3))
        .join(),
    )

    expect(new Set(matrices).size).toBe(VIEW_MODES.length)
  })

  it('tightens the framing at every orthographic zoom step', () => {
    const player = createPlayerState()

    for (const mode of ['overhead', 'isometric'] as const) {
      // The first element of an orthographic projection grows as the frustum
      // narrows, which is how these cameras zoom without moving.
      const scales = Array.from(
        { length: ZOOM_LEVELS[mode] },
        (_, zoom) =>
          createCameraState(
            { mode, zoom },
            player,
            OPTIONS,
          ).projectionMatrix.toArray()[0],
      )

      for (let step = 1; step < scales.length; step += 1) {
        expect(scales[step]).toBeGreaterThan(scales[step - 1])
      }
    }
  })

  it('walks the perspective camera closer at every zoom step', () => {
    const player = createPlayerState()
    const distances = Array.from(
      { length: ZOOM_LEVELS.perspective },
      (_, zoom) =>
        createCameraState(
          { mode: 'perspective', zoom },
          player,
          OPTIONS,
        ).position.distanceTo(player.position),
    )

    for (let step = 1; step < distances.length; step += 1) {
      expect(distances[step]).toBeLessThan(distances[step - 1])
    }
  })

  it('clamps zoom steps that fall outside a view', () => {
    const player = createPlayerState()
    const lowest = createCameraState(
      { mode: 'isometric', zoom: -5 },
      player,
      OPTIONS,
    )
    const highest = createCameraState(
      { mode: 'isometric', zoom: 99 },
      player,
      OPTIONS,
    )

    expect(lowest.projectionMatrix.toArray()).toEqual(
      createCameraState(
        { mode: 'isometric', zoom: 0 },
        player,
        OPTIONS,
      ).projectionMatrix.toArray(),
    )
    expect(highest.projectionMatrix.toArray()).toEqual(
      createCameraState(
        { mode: 'isometric', zoom: ZOOM_LEVELS.isometric - 1 },
        player,
        OPTIONS,
      ).projectionMatrix.toArray(),
    )
  })

  it('treats the closest perspective step as first person', () => {
    const player = createPlayerState()
    player.facing = Math.PI / 2
    const view = {
      mode: 'perspective' as const,
      zoom: ZOOM_LEVELS.perspective - 1,
    }

    expect(isFirstPerson(view)).toBe(true)
    expect(isFirstPerson({ mode: 'perspective', zoom: 0 })).toBe(false)
    expect(isFirstPerson({ mode: 'isometric', zoom: 3 })).toBe(false)

    const camera = createCameraState(view, player, OPTIONS)
    const eye = camera.position.clone().sub(player.position)

    expect(eye.x).toBeCloseTo(0)
    expect(eye.z).toBeCloseTo(0)
    expect(eye.y).toBeGreaterThan(1.2)
    expect(eye.y).toBeLessThan(2)
  })

  it('points the first person camera along the wanderer facing', () => {
    const player = createPlayerState()
    player.facing = Math.PI / 2
    const facing = getFacingDirection(player)

    expect(facing.x).toBeCloseTo(1)
    expect(facing.z).toBeCloseTo(0)

    const view = {
      mode: 'perspective' as const,
      zoom: ZOOM_LEVELS.perspective - 1,
    }
    const ahead = new Vector3(0, 1.62, 0)
      .add(player.position)
      .addScaledVector(facing, 3)
      .applyMatrix4(createCameraState(view, player, OPTIONS).viewMatrix)

    // Straight ahead of the camera means centred on screen, looking down -z.
    expect(ahead.x).toBeCloseTo(0)
    expect(ahead.y).toBeCloseTo(0)
    expect(ahead.z).toBeLessThan(0)
  })

  it('places the isometric camera above and diagonal to the player', () => {
    const player = createPlayerState()
    const camera = createCameraState(
      { mode: 'isometric', zoom: 2 },
      player,
      OPTIONS,
    )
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
    const camera = createCameraState(
      { mode: 'isometric', zoom: 2 },
      player,
      OPTIONS,
    )
    const { forward } = getMovementBasis('isometric')
    const toCamera = camera.position.clone().sub(player.position).setY(0)

    expect(forward.dot(toCamera)).toBeLessThan(0)
  })
})
