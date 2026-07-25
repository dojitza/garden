import type { Matrix4, Vector3 } from 'three'

import type { RgbColor } from './palette.ts'

export type ViewMode = 'overhead' | 'isometric' | 'perspective'
export type SurfacePattern = 'ground' | 'bark' | 'foliage' | 'cloth'
/** Silhouettes are outlined between groups, never inside one. */
export type OutlineGroup = 'ground' | 'tree' | 'player'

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

export interface Material {
  /** Shade ramp ordered from deepest shadow to brightest highlight. */
  ramp: readonly RgbColor[]
  pattern: SurfacePattern
}

export interface TriangleMesh {
  name: string
  vertices: readonly Vector3[]
  triangles: readonly (readonly [number, number, number])[]
  modelMatrix: Matrix4
  material: Material
  group: OutlineGroup
}

/** A soft blob of ground shade cast by a standing object. */
export interface ShadowCaster {
  x: number
  z: number
  radius: number
  strength: number
}

export interface Scene {
  meshes: readonly TriangleMesh[]
  shadows: readonly ShadowCaster[]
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
}

export interface PixelFrame {
  width: number
  height: number
  /** Row-major RGBA bytes, ready for `ImageData`. */
  pixels: Uint8ClampedArray<ArrayBuffer>
}
