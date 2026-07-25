import { describe, expect, it } from 'vitest'

import { FIXED_TIMESTEP_SECONDS, TURN_SPEED } from '../src/core/config.ts'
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
  it('turns gradually toward the way the wanderer is walking', () => {
    const world = createWorld()
    const player = createPlayerState()
    player.facing = 0

    const maxStep = TURN_SPEED * FIXED_TIMESTEP_SECONDS
    let previous = player.facing

    for (let frame = 0; frame < 3; frame += 1) {
      stepSimulation(
        player,
        { ...STILL, right: true },
        FIXED_TIMESTEP_SECONDS,
        world,
        'overhead',
      )
      const turned = Math.abs(player.facing - previous)
      expect(turned).toBeGreaterThan(0)
      expect(turned).toBeLessThanOrEqual(maxStep + 1e-9)
      previous = player.facing
    }

    // Given enough frames it settles on the heading, here due east.
    for (let frame = 0; frame < 60; frame += 1) {
      stepSimulation(
        player,
        { ...STILL, right: true },
        FIXED_TIMESTEP_SECONDS,
        world,
        'overhead',
      )
    }

    expect(player.facing).toBeCloseTo(Math.PI / 2)
  })

  it('takes the short way round when reversing direction', () => {
    const world = createWorld()
    const player = createPlayerState()
    player.facing = -Math.PI + 0.05

    stepSimulation(
      player,
      { ...STILL, forward: true, left: true },
      FIXED_TIMESTEP_SECONDS,
      world,
      'overhead',
    )

    // Target is -3PI/4, so it must wrap backwards rather than sweep forwards.
    expect(player.facing).toBeLessThan(Math.PI)
    expect(player.facing).toBeGreaterThan(-Math.PI)
  })

  it('normalizes diagonal movement speed', () => {
    const world = createWorld()
    const straight = createPlayerState()
    const diagonal = createPlayerState()
    const start = createPlayerState().position.clone()

    stepSimulation(straight, { ...STILL, forward: true }, 1, world, 'overhead')
    stepSimulation(
      diagonal,
      { ...STILL, forward: true, right: true },
      1,
      world,
      'overhead',
    )

    expect(straight.position.distanceTo(start)).toBeCloseTo(3.25)
    expect(diagonal.position.distanceTo(start)).toBeCloseTo(3.25)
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
