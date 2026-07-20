import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three'

import { meshFromGeometry } from './mesh.ts'
import type { PlayerState, TriangleMesh, WorldState } from './types.ts'

function transform(
  position: Vector3,
  rotation = new Euler(),
  scale = new Vector3(1, 1, 1),
): Matrix4 {
  return new Matrix4().compose(
    position,
    new Quaternion().setFromEuler(rotation),
    scale,
  )
}

function createGround(): TriangleMesh {
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      [-12, 0, -12, -12, 0, 12, 12, 0, 12, 12, 0, -12],
      3,
    ),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3])

  return meshFromGeometry({
    name: 'garden floor',
    geometry,
    intensity: 0.72,
    pattern: 'ground',
  })
}

function createTree(center: Vector3): TriangleMesh[] {
  return [
    meshFromGeometry({
      name: 'tree trunk',
      geometry: new CylinderGeometry(0.42, 0.62, 3.1, 7, 2),
      modelMatrix: transform(center.clone().add(new Vector3(0, 1.55, 0))),
      intensity: 0.63,
      pattern: 'bark',
    }),
    meshFromGeometry({
      name: 'tree crown',
      geometry: new IcosahedronGeometry(1, 1),
      modelMatrix: transform(
        center.clone().add(new Vector3(0, 3.65, 0)),
        new Euler(0, 0.22, 0.08),
        new Vector3(2.05, 1.72, 1.85),
      ),
      intensity: 0.74,
      pattern: 'foliage',
    }),
    meshFromGeometry({
      name: 'tree crown west',
      geometry: new IcosahedronGeometry(1, 0),
      modelMatrix: transform(
        center.clone().add(new Vector3(-1.28, 3.38, 0.08)),
        new Euler(0.12, 0, -0.08),
        new Vector3(1.18, 1.1, 1.12),
      ),
      intensity: 0.68,
      pattern: 'foliage',
    }),
    meshFromGeometry({
      name: 'tree crown east',
      geometry: new IcosahedronGeometry(1, 0),
      modelMatrix: transform(
        center.clone().add(new Vector3(1.24, 3.44, -0.12)),
        new Euler(-0.08, 0.3, 0.12),
        new Vector3(1.12, 1.2, 1.16),
      ),
      intensity: 0.79,
      pattern: 'foliage',
    }),
  ]
}

function createPlayerMeshes(): TriangleMesh[] {
  return [
    meshFromGeometry({
      name: 'wanderer body',
      geometry: new ConeGeometry(0.46, 1.12, 6, 1),
      modelMatrix: transform(new Vector3(0, 0.7, 0)),
      intensity: 0.94,
      pattern: 'player',
    }),
    meshFromGeometry({
      name: 'wanderer head',
      geometry: new IcosahedronGeometry(0.34, 0),
      modelMatrix: transform(new Vector3(0, 1.48, 0)),
      intensity: 1,
      pattern: 'player',
    }),
    meshFromGeometry({
      name: 'wanderer facing marker',
      geometry: new ConeGeometry(0.16, 0.48, 4, 1),
      modelMatrix: transform(
        new Vector3(0, 1.18, -0.38),
        new Euler(-Math.PI / 2, 0, 0),
      ),
      intensity: 0.88,
      pattern: 'player',
    }),
  ]
}

export function createWorld(): WorldState {
  const treeCenter = new Vector3(0, 0, -2.25)

  return {
    staticMeshes: [createGround(), ...createTree(treeCenter)],
    playerMeshes: createPlayerMeshes(),
    bounds: {
      minX: -10.5,
      maxX: 10.5,
      minZ: -10.5,
      maxZ: 10.5,
    },
    tree: {
      center: treeCenter,
      collisionRadius: 1.08,
    },
    playerRadius: 0.36,
    light: {
      ambient: 0.24,
      directional: 0.82,
      directionToLight: new Vector3(-0.48, 1, 0.36).normalize(),
    },
  }
}

export function createPlayerState(): PlayerState {
  return {
    position: new Vector3(0, 0, 4.5),
    facing: 0,
  }
}

export function getSceneMeshes(
  world: WorldState,
  player: PlayerState,
): TriangleMesh[] {
  const playerTransform = new Matrix4()
    .makeRotationY(player.facing)
    .setPosition(player.position)

  const transformedPlayer = world.playerMeshes.map((mesh) => ({
    ...mesh,
    modelMatrix: playerTransform.clone().multiply(mesh.modelMatrix),
  }))

  return [...world.staticMeshes, ...transformedPlayer]
}
