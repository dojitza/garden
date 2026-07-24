import { Matrix4, Vector3 } from 'three'
import type { BufferGeometry } from 'three'

import type { RgbColor } from './palette.ts'
import type { OutlineGroup, SurfacePattern, TriangleMesh } from './types.ts'

interface MeshOptions {
  name: string
  geometry: BufferGeometry
  modelMatrix?: Matrix4
  ramp: readonly RgbColor[]
  pattern: SurfacePattern
  group: OutlineGroup
}

export function meshFromGeometry({
  name,
  geometry,
  modelMatrix = new Matrix4(),
  ramp,
  pattern,
  group,
}: MeshOptions): TriangleMesh {
  const position = geometry.getAttribute('position')
  const vertices: Vector3[] = []

  for (let index = 0; index < position.count; index += 1) {
    vertices.push(new Vector3().fromBufferAttribute(position, index))
  }

  const triangles: [number, number, number][] = []
  const geometryIndex = geometry.getIndex()

  if (geometryIndex) {
    for (let index = 0; index < geometryIndex.count; index += 3) {
      triangles.push([
        geometryIndex.getX(index),
        geometryIndex.getX(index + 1),
        geometryIndex.getX(index + 2),
      ])
    }
  } else {
    for (let index = 0; index < position.count; index += 3) {
      triangles.push([index, index + 1, index + 2])
    }
  }

  geometry.dispose()

  return {
    name,
    vertices,
    triangles,
    modelMatrix: modelMatrix.clone(),
    material: { ramp, pattern },
    group,
  }
}
