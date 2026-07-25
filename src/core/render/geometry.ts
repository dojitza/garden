import type { Matrix4, Vector3 } from 'three'
import { Vector4 } from 'three'

/** Anything at or behind this homogeneous depth is clipped away. */
const NEAR_W = 0.0005

export interface ProjectedVertex {
  x: number
  y: number
  depth: number
  inverseW: number
  world: Vector3
}

interface ClipVertex {
  clip: Vector4
  world: Vector3
}

export function edgeFunction(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  px: number,
  py: number,
): number {
  return (px - ax) * (by - ay) - (py - ay) * (bx - ax)
}

function toClipSpace(
  local: Vector3,
  model: Matrix4,
  viewProjection: Matrix4,
): ClipVertex {
  const world = local.clone().applyMatrix4(model)
  return {
    clip: new Vector4(world.x, world.y, world.z, 1).applyMatrix4(
      viewProjection,
    ),
    world,
  }
}

function lerpClipVertex(
  from: ClipVertex,
  to: ClipVertex,
  amount: number,
): ClipVertex {
  return {
    clip: from.clip.clone().lerp(to.clip, amount),
    world: from.world.clone().lerp(to.world, amount),
  }
}

/**
 * Sutherland-Hodgman clipping against the near plane. Large surfaces such as
 * the ground plane routinely straddle the camera, and dropping those triangles
 * outright would punch holes straight through the world.
 */
function clipToNearPlane(polygon: readonly ClipVertex[]): ClipVertex[] {
  const clipped: ClipVertex[] = []

  for (let index = 0; index < polygon.length; index += 1) {
    const current = polygon[index]
    const previous = polygon[(index + polygon.length - 1) % polygon.length]
    const currentInside = current.clip.w > NEAR_W
    const previousInside = previous.clip.w > NEAR_W

    if (currentInside !== previousInside) {
      const amount =
        (NEAR_W - previous.clip.w) / (current.clip.w - previous.clip.w)
      clipped.push(lerpClipVertex(previous, current, amount))
    }

    if (currentInside) {
      clipped.push(current)
    }
  }

  return clipped
}

function toScreenSpace(
  vertex: ClipVertex,
  width: number,
  height: number,
): ProjectedVertex {
  const inverseW = 1 / vertex.clip.w

  return {
    x: (vertex.clip.x * inverseW * 0.5 + 0.5) * width,
    y: (1 - (vertex.clip.y * inverseW * 0.5 + 0.5)) * height,
    depth: vertex.clip.z * inverseW * 0.5 + 0.5,
    inverseW,
    world: vertex.world,
  }
}

/** Projects and clips one triangle into zero, one, or two drawable triangles. */
export function projectTriangle(
  localA: Vector3,
  localB: Vector3,
  localC: Vector3,
  model: Matrix4,
  viewProjection: Matrix4,
  width: number,
  height: number,
): ProjectedVertex[][] {
  const polygon = clipToNearPlane([
    toClipSpace(localA, model, viewProjection),
    toClipSpace(localB, model, viewProjection),
    toClipSpace(localC, model, viewProjection),
  ])

  if (polygon.length < 3) {
    return []
  }

  const screen = polygon.map((vertex) => toScreenSpace(vertex, width, height))
  const triangles: ProjectedVertex[][] = []

  for (let index = 1; index + 1 < screen.length; index += 1) {
    triangles.push([screen[0], screen[index], screen[index + 1]])
  }

  return triangles
}
