import { Matrix4, Vector4 } from 'three'
import type { Vector3 } from 'three'

import type {
  AsciiFrame,
  CameraState,
  RenderOptions,
  SurfacePattern,
  TriangleMesh,
  WorldState,
} from '../types.ts'

const GLYPH_RAMP = [
  ' ',
  '.',
  ',',
  ':',
  ';',
  'i',
  'l',
  'o',
  'x',
  '%',
  '#',
  '@',
] as const
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const

interface ProjectedVertex {
  x: number
  y: number
  depth: number
  inverseW: number
  world: Vector3
}

function edge(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  px: number,
  py: number,
): number {
  return (px - ax) * (by - ay) - (py - ay) * (bx - ax)
}

function hash2d(x: number, z: number): number {
  const value = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453
  return value - Math.floor(value)
}

function patternIntensity(pattern: SurfacePattern, world: Vector3): number {
  switch (pattern) {
    case 'ground': {
      const checker =
        (Math.floor(world.x * 1.35) + Math.floor(world.z * 1.35)) & 1
      const tuft = hash2d(Math.floor(world.x * 2), Math.floor(world.z * 2))
      return 0.7 + checker * 0.1 + tuft * 0.13
    }
    case 'bark':
      return 0.76 + Math.sin(world.y * 8 + world.x * 5) * 0.12
    case 'foliage':
      return (
        0.72 + hash2d(Math.floor(world.x * 4), Math.floor(world.z * 4)) * 0.28
      )
    case 'player':
      return 1
  }
}

function toGlyph(intensity: number, x: number, y: number): string {
  const threshold = (BAYER_4X4[y & 3]?.[x & 3] ?? 0) / 16 - 0.47
  const dithered = Math.max(0, Math.min(1, intensity + threshold * 0.17))
  const index = Math.min(
    GLYPH_RAMP.length - 1,
    Math.floor(dithered * GLYPH_RAMP.length),
  )
  return GLYPH_RAMP[index] ?? ' '
}

function projectVertex(
  local: Vector3,
  model: Matrix4,
  viewProjection: Matrix4,
  width: number,
  height: number,
): ProjectedVertex | null {
  const world = local.clone().applyMatrix4(model)
  const clip = new Vector4(world.x, world.y, world.z, 1).applyMatrix4(
    viewProjection,
  )

  if (clip.w <= 0.0001) {
    return null
  }

  const inverseW = 1 / clip.w
  const ndcX = clip.x * inverseW
  const ndcY = clip.y * inverseW
  const ndcZ = clip.z * inverseW

  if (ndcZ < -1.1 || ndcZ > 1.1) {
    return null
  }

  return {
    x: (ndcX * 0.5 + 0.5) * (width - 1),
    y: (1 - (ndcY * 0.5 + 0.5)) * (height - 1),
    depth: ndcZ * 0.5 + 0.5,
    inverseW,
    world,
  }
}

function perspectiveWeight(
  weight: number,
  vertex: ProjectedVertex,
  reciprocalW: number,
): number {
  return (weight * vertex.inverseW) / reciprocalW
}

export function renderAsciiFrame(
  meshes: readonly TriangleMesh[],
  world: WorldState,
  camera: CameraState,
  options: RenderOptions,
): AsciiFrame {
  const width = Math.max(12, Math.floor(options.width))
  const height = Math.max(8, Math.floor(options.height))
  const depthBuffer = new Float64Array(width * height)
  depthBuffer.fill(Number.POSITIVE_INFINITY)
  const intensities = new Float32Array(width * height)

  const viewProjection = camera.projectionMatrix
    .clone()
    .multiply(camera.viewMatrix)

  for (const mesh of meshes) {
    const normalMatrix = new Matrix4()
      .copy(mesh.modelMatrix)
      .invert()
      .transpose()

    for (const triangle of mesh.triangles) {
      const localA = mesh.vertices[triangle[0]]
      const localB = mesh.vertices[triangle[1]]
      const localC = mesh.vertices[triangle[2]]
      if (!localA || !localB || !localC) continue

      const a = projectVertex(
        localA,
        mesh.modelMatrix,
        viewProjection,
        width,
        height,
      )
      const b = projectVertex(
        localB,
        mesh.modelMatrix,
        viewProjection,
        width,
        height,
      )
      const c = projectVertex(
        localC,
        mesh.modelMatrix,
        viewProjection,
        width,
        height,
      )
      if (!a || !b || !c) continue

      const area = edge(a.x, a.y, b.x, b.y, c.x, c.y)
      if (Math.abs(area) < 0.0001) continue

      const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)))
      const maxX = Math.min(width - 1, Math.ceil(Math.max(a.x, b.x, c.x)))
      const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)))
      const maxY = Math.min(height - 1, Math.ceil(Math.max(a.y, b.y, c.y)))

      const localNormal = localB
        .clone()
        .sub(localA)
        .cross(localC.clone().sub(localA))
        .normalize()
      const worldNormal = localNormal.transformDirection(normalMatrix)
      const diffuse = Math.max(0, worldNormal.dot(world.light.directionToLight))
      const faceLight = Math.min(
        1,
        world.light.ambient + world.light.directional * diffuse,
      )

      for (let y = minY; y <= maxY; y += 1) {
        for (let x = minX; x <= maxX; x += 1) {
          const sampleX = x + 0.5
          const sampleY = y + 0.5
          const weightA = edge(b.x, b.y, c.x, c.y, sampleX, sampleY) / area
          const weightB = edge(c.x, c.y, a.x, a.y, sampleX, sampleY) / area
          const weightC = 1 - weightA - weightB

          if (weightA < -0.0001 || weightB < -0.0001 || weightC < -0.0001)
            continue

          const depth =
            weightA * a.depth + weightB * b.depth + weightC * c.depth
          const index = y * width + x
          if (depth >= (depthBuffer[index] ?? Number.POSITIVE_INFINITY))
            continue

          const reciprocalW =
            weightA * a.inverseW + weightB * b.inverseW + weightC * c.inverseW
          if (reciprocalW <= 0) continue

          const correctedA = perspectiveWeight(weightA, a, reciprocalW)
          const correctedB = perspectiveWeight(weightB, b, reciprocalW)
          const correctedC = perspectiveWeight(weightC, c, reciprocalW)
          const worldPoint = a.world
            .clone()
            .multiplyScalar(correctedA)
            .add(b.world.clone().multiplyScalar(correctedB))
            .add(c.world.clone().multiplyScalar(correctedC))

          const surface = patternIntensity(mesh.material.pattern, worldPoint)
          const distanceFade = Math.max(0.62, 1 - depth * 0.27)
          depthBuffer[index] = depth
          intensities[index] = Math.max(
            0.04,
            Math.min(
              1,
              mesh.material.intensity * faceLight * surface * distanceFade,
            ),
          )
        }
      }
    }
  }

  const rows: string[] = []
  for (let y = 0; y < height; y += 1) {
    let row = ''
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x
      const intensity = intensities[index] ?? 0
      row += intensity <= 0 ? ' ' : toGlyph(intensity, x, y)
    }
    rows.push(row.replace(/ +$/u, ''))
  }

  return { width, height, rows }
}
