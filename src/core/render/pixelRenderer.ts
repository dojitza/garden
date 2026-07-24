import { Matrix4 } from 'three'

import {
  OUTLINE_INK,
  SHADOW_TINT,
  SKY_HORIZON,
  pickShade,
  quantizeIndex,
} from '../palette.ts'
import type {
  CameraState,
  OutlineGroup,
  PixelFrame,
  RenderOptions,
  Scene,
  WorldState,
} from '../types.ts'
import { edgeFunction, projectTriangle } from './geometry.ts'
import {
  SKY_BANDS,
  shadowStrength,
  skyBandIndex,
  surfaceVariation,
} from './shading.ts'

const GROUP_IDS: Record<OutlineGroup, number> = {
  ground: 0,
  tree: 1,
  player: 2,
}
const SKY_GROUP = -1
const OUTLINE_STRENGTH = 0.55
const FOG_START = 9
const FOG_RANGE = 26
const FOG_MAX = 0.42
const FOG_STEPS = 4

function fillSky(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): void {
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const band = SKY_BANDS[skyBandIndex(x, y, height)]
      const offset = (y * width + x) * 4
      pixels[offset] = band[0]
      pixels[offset + 1] = band[1]
      pixels[offset + 2] = band[2]
      pixels[offset + 3] = 255
    }
  }
}

/** Darkens the nearer side of every silhouette boundary. */
function drawOutlines(
  pixels: Uint8ClampedArray,
  groups: Int8Array,
  depths: Float64Array,
  width: number,
  height: number,
): void {
  const outlined = new Uint8Array(width * height)

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x
      const group = groups[index]

      if (x + 1 < width && groups[index + 1] !== group) {
        outlined[depths[index] <= depths[index + 1] ? index : index + 1] = 1
      }
      if (y + 1 < height && groups[index + width] !== group) {
        outlined[
          depths[index] <= depths[index + width] ? index : index + width
        ] = 1
      }
    }
  }

  for (let index = 0; index < outlined.length; index += 1) {
    if (!outlined[index]) continue
    const offset = index * 4
    pixels[offset] += (OUTLINE_INK[0] - pixels[offset]) * OUTLINE_STRENGTH
    pixels[offset + 1] +=
      (OUTLINE_INK[1] - pixels[offset + 1]) * OUTLINE_STRENGTH
    pixels[offset + 2] +=
      (OUTLINE_INK[2] - pixels[offset + 2]) * OUTLINE_STRENGTH
  }
}

export function renderPixelFrame(
  scene: Scene,
  world: WorldState,
  camera: CameraState,
  options: RenderOptions,
): PixelFrame {
  const width = Math.max(16, Math.floor(options.width))
  const height = Math.max(12, Math.floor(options.height))
  const pixels = new Uint8ClampedArray(width * height * 4)
  const depths = new Float64Array(width * height).fill(Number.POSITIVE_INFINITY)
  const groups = new Int8Array(width * height).fill(SKY_GROUP)
  const applyFog = camera.mode === 'perspective'
  const cameraX = camera.position.x
  const cameraY = camera.position.y
  const cameraZ = camera.position.z

  fillSky(pixels, width, height)

  const viewProjection = camera.projectionMatrix
    .clone()
    .multiply(camera.viewMatrix)

  for (const mesh of scene.meshes) {
    const groupId = GROUP_IDS[mesh.group]
    const isGround = mesh.group === 'ground'
    const ramp = mesh.material.ramp
    const pattern = mesh.material.pattern
    const normalMatrix = new Matrix4()
      .copy(mesh.modelMatrix)
      .invert()
      .transpose()

    for (const triangle of mesh.triangles) {
      const localA = mesh.vertices[triangle[0]]
      const localB = mesh.vertices[triangle[1]]
      const localC = mesh.vertices[triangle[2]]

      const normal = localB
        .clone()
        .sub(localA)
        .cross(localC.clone().sub(localA))
        .normalize()
        .transformDirection(normalMatrix)
      const diffuse = Math.max(0, normal.dot(world.light.directionToLight))
      const faceLight = world.light.ambient + world.light.directional * diffuse

      const clipped = projectTriangle(
        localA,
        localB,
        localC,
        mesh.modelMatrix,
        viewProjection,
        width,
        height,
      )

      for (const [a, b, c] of clipped) {
        const area = edgeFunction(a.x, a.y, b.x, b.y, c.x, c.y)
        if (Math.abs(area) < 0.00001) continue

        const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)))
        const maxX = Math.min(width - 1, Math.ceil(Math.max(a.x, b.x, c.x)))
        const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)))
        const maxY = Math.min(height - 1, Math.ceil(Math.max(a.y, b.y, c.y)))

        for (let y = minY; y <= maxY; y += 1) {
          for (let x = minX; x <= maxX; x += 1) {
            const sampleX = x + 0.5
            const sampleY = y + 0.5
            const weightA =
              edgeFunction(b.x, b.y, c.x, c.y, sampleX, sampleY) / area
            const weightB =
              edgeFunction(c.x, c.y, a.x, a.y, sampleX, sampleY) / area
            const weightC = 1 - weightA - weightB
            if (weightA < 0 || weightB < 0 || weightC < 0) continue

            const depth =
              weightA * a.depth + weightB * b.depth + weightC * c.depth
            const index = y * width + x
            if (depth >= depths[index]) continue

            const reciprocalW =
              weightA * a.inverseW + weightB * b.inverseW + weightC * c.inverseW
            if (reciprocalW <= 0) continue

            const ca = (weightA * a.inverseW) / reciprocalW
            const cb = (weightB * b.inverseW) / reciprocalW
            const cc = (weightC * c.inverseW) / reciprocalW
            const worldX = a.world.x * ca + b.world.x * cb + c.world.x * cc
            const worldY = a.world.y * ca + b.world.y * cb + c.world.y * cc
            const worldZ = a.world.z * ca + b.world.z * cb + c.world.z * cc

            const shade = pickShade(
              ramp,
              faceLight * surfaceVariation(pattern, worldX, worldY, worldZ),
            )
            let red = shade[0]
            let green = shade[1]
            let blue = shade[2]

            if (isGround) {
              const shadow = shadowStrength(worldX, worldZ, scene.shadows)
              if (shadow > 0) {
                red += (SHADOW_TINT[0] - red) * shadow
                green += (SHADOW_TINT[1] - green) * shadow
                blue += (SHADOW_TINT[2] - blue) * shadow
              }
            }

            if (applyFog) {
              const dx = worldX - cameraX
              const dy = worldY - cameraY
              const dz = worldZ - cameraZ
              const distance = Math.sqrt(dx * dx + dy * dy + dz * dz)
              const fog =
                (quantizeIndex(
                  (distance - FOG_START) / FOG_RANGE,
                  FOG_STEPS,
                  x,
                  y,
                ) /
                  (FOG_STEPS - 1)) *
                FOG_MAX
              if (fog > 0) {
                red += (SKY_HORIZON[0] - red) * fog
                green += (SKY_HORIZON[1] - green) * fog
                blue += (SKY_HORIZON[2] - blue) * fog
              }
            }

            depths[index] = depth
            groups[index] = groupId
            const offset = index * 4
            pixels[offset] = red
            pixels[offset + 1] = green
            pixels[offset + 2] = blue
            pixels[offset + 3] = 255
          }
        }
      }
    }
  }

  drawOutlines(pixels, groups, depths, width, height)

  return { width, height, pixels }
}
