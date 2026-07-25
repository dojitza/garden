import { Vector3 } from 'three'

import { getMovementBasis } from './cameras.ts'
import { PLAYER_SPEED, TURN_SPEED } from './config.ts'
import type { InputState, PlayerState, ViewMode, WorldState } from './types.ts'

function collidesWithTree(position: Vector3, world: WorldState): boolean {
  const deltaX = position.x - world.tree.center.x
  const deltaZ = position.z - world.tree.center.z
  const minimumDistance = world.tree.collisionRadius + world.playerRadius
  return deltaX * deltaX + deltaZ * deltaZ < minimumDistance * minimumDistance
}

function clampToBounds(position: Vector3, world: WorldState): Vector3 {
  position.x = Math.min(
    world.bounds.maxX - world.playerRadius,
    Math.max(world.bounds.minX + world.playerRadius, position.x),
  )
  position.z = Math.min(
    world.bounds.maxZ - world.playerRadius,
    Math.max(world.bounds.minZ + world.playerRadius, position.z),
  )
  return position
}

function resolveMovement(
  current: Vector3,
  delta: Vector3,
  world: WorldState,
): Vector3 {
  const fullMove = clampToBounds(current.clone().add(delta), world)
  if (!collidesWithTree(fullMove, world)) {
    return fullMove
  }

  const xMove = clampToBounds(
    current.clone().add(new Vector3(delta.x, 0, 0)),
    world,
  )
  const zMove = clampToBounds(
    current.clone().add(new Vector3(0, 0, delta.z)),
    world,
  )
  const xIsOpen = !collidesWithTree(xMove, world)
  const zIsOpen = !collidesWithTree(zMove, world)

  if (xIsOpen && zIsOpen) {
    return Math.abs(delta.x) >= Math.abs(delta.z) ? xMove : zMove
  }
  if (xIsOpen) return xMove
  if (zIsOpen) return zMove
  return current.clone()
}

/** Shortest signed angle from `from` to `to`, wrapped to [-PI, PI]. */
function angleDelta(from: number, to: number): number {
  const delta = to - from
  return Math.atan2(Math.sin(delta), Math.cos(delta))
}

/**
 * Rotates toward a heading at a capped rate. Snapping instantly would whip the
 * first-person camera around every time the walking direction changes.
 */
function turnToward(current: number, target: number, maxStep: number): number {
  const delta = angleDelta(current, target)
  if (Math.abs(delta) <= maxStep) return target
  const turned = current + Math.sign(delta) * maxStep
  return Math.atan2(Math.sin(turned), Math.cos(turned))
}

export function stepSimulation(
  player: PlayerState,
  input: InputState,
  elapsedSeconds: number,
  world: WorldState,
  mode: ViewMode,
): void {
  const horizontal = Number(input.right) - Number(input.left)
  const vertical = Number(input.forward) - Number(input.backward)

  if (horizontal === 0 && vertical === 0) {
    return
  }

  const { forward, right } = getMovementBasis(mode)
  const movement = right
    .multiplyScalar(horizontal)
    .add(forward.multiplyScalar(vertical))
    .normalize()
    .multiplyScalar(PLAYER_SPEED * elapsedSeconds)

  const nextPosition = resolveMovement(player.position, movement, world)
  const actualMovement = nextPosition.clone().sub(player.position)

  if (actualMovement.lengthSq() > 1e-10) {
    player.position.copy(nextPosition)
    player.facing = turnToward(
      player.facing,
      Math.atan2(actualMovement.x, -actualMovement.z),
      TURN_SPEED * elapsedSeconds,
    )
  }
}
