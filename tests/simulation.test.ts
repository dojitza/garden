import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'

import { stepSimulation } from '../src/core/simulation.ts'
import type { InputState } from '../src/core/types.ts'
import { createPlayerState, createWorld } from '../src/core/world.ts'

const STILL: InputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
}

describe('garden simulation', () => {
  it('normalizes diagonal movement speed', () => {
    const world = createWorld()
    const straight = createPlayerState()
    const diagonal = createPlayerState()

    stepSimulation(straight, { ...STILL, forward: true }, 1, world, 'overhead')
    stepSimulation(
      diagonal,
      { ...STILL, forward: true, right: true },
      1,
      world,
      'overhead',
    )

    expect(straight.position.distanceTo(new Vector3(0, 0, 4.5))).toBeCloseTo(
      3.25,
    )
    expect(diagonal.position.distanceTo(new Vector3(0, 0, 4.5))).toBeCloseTo(
      3.25,
    )
  })

  it('prevents walking through the tree trunk', () => {
    const world = createWorld()
    const player = createPlayerState()
    player.position.set(0, 0, -0.75)

    stepSimulation(player, { ...STILL, forward: true }, 1, world, 'overhead')

    const distance = Math.hypot(
      player.position.x - world.tree.center.x,
      player.position.z - world.tree.center.z,
    )
    expect(distance).toBeGreaterThanOrEqual(
      world.tree.collisionRadius + world.playerRadius,
    )
  })

  it('clamps the wanderer to the garden bounds', () => {
    const world = createWorld()
    const player = createPlayerState()
    player.position.set(world.bounds.maxX - world.playerRadius, 0, 5)

    stepSimulation(player, { ...STILL, right: true }, 2, world, 'overhead')

    expect(player.position.x).toBe(world.bounds.maxX - world.playerRadius)
  })
})
