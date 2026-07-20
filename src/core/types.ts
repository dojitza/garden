import type { Matrix4, Vector3 } from 'three'

export type ViewMode = 'overhead' | 'perspective'
export type SurfacePattern = 'ground' | 'bark' | 'foliage' | 'player'

export interface InputState {
  forward: boolean
  backward: boolean
  left: boolean
  right: boolean
}

export interface PlayerState {
  position: Vector3
  facing: number
}

export interface TriangleMesh {
  name: string
  vertices: readonly Vector3[]
  triangles: readonly (readonly [number, number, number])[]
  modelMatrix: Matrix4
  material: {
    intensity: number
    pattern: SurfacePattern
  }
}

export interface WorldState {
  staticMeshes: readonly TriangleMesh[]
  playerMeshes: readonly TriangleMesh[]
  bounds: {
    minX: number
    maxX: number
    minZ: number
    maxZ: number
  }
  tree: {
    center: Vector3
    collisionRadius: number
  }
  playerRadius: number
  light: {
    ambient: number
    directional: number
    directionToLight: Vector3
  }
}

export interface CameraState {
  mode: ViewMode
  position: Vector3
  viewMatrix: Matrix4
  projectionMatrix: Matrix4
}

export interface RenderOptions {
  width: number
  height: number
  cellAspect: number
}

export interface AsciiFrame {
  width: number
  height: number
  rows: readonly string[]
}
