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
import {
  BARK_RAMP,
  CLOAK_RAMP,
  FOLIAGE_RAMP,
  GRASS_RAMP,
  LANTERN_RAMP,
  SKIN_RAMP,
} from './palette.ts'
import type { PlayerState, Scene, TriangleMesh, WorldState } from './types.ts'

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
      [-26, 0, -26, -26, 0, 26, 26, 0, 26, 26, 0, -26],
      3,
    ),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3])

  return meshFromGeometry({
    name: 'garden floor',
    geometry,
    ramp: GRASS_RAMP,
    pattern: 'ground',
    group: 'ground',
  })
}

function createTree(center: Vector3): TriangleMesh[] {
  return [
    meshFromGeometry({
      name: 'tree trunk',
      geometry: new CylinderGeometry(0.42, 0.62, 3.1, 7, 2),
      modelMatrix: transform(center.clone().add(new Vector3(0, 1.55, 0))),
      ramp: BARK_RAMP,
      pattern: 'bark',
      group: 'tree',
    }),
    meshFromGeometry({
      name: 'tree crown',
      geometry: new IcosahedronGeometry(1, 1),
      modelMatrix: transform(
        center.clone().add(new Vector3(0, 3.65, 0)),
        new Euler(0, 0.22, 0.08),
        new Vector3(2.05, 1.72, 1.85),
      ),
      ramp: FOLIAGE_RAMP,
      pattern: 'foliage',
      group: 'tree',
    }),
    meshFromGeometry({
      name: 'tree crown west',
      geometry: new IcosahedronGeometry(1, 0),
      modelMatrix: transform(
        center.clone().add(new Vector3(-1.28, 3.38, 0.08)),
        new Euler(0.12, 0, -0.08),
        new Vector3(1.18, 1.1, 1.12),
      ),
      ramp: FOLIAGE_RAMP,
      pattern: 'foliage',
      group: 'tree',
    }),
    meshFromGeometry({
      name: 'tree crown east',
      geometry: new IcosahedronGeometry(1, 0),
      modelMatrix: transform(
        center.clone().add(new Vector3(1.24, 3.44, -0.12)),
        new Euler(-0.08, 0.3, 0.12),
        new Vector3(1.12, 1.2, 1.16),
      ),
      ramp: FOLIAGE_RAMP,
      pattern: 'foliage',
      group: 'tree',
    }),
  ]
}

function createPlayerMeshes(): TriangleMesh[] {
  return [
    meshFromGeometry({
      name: 'wanderer cloak',
      geometry: new ConeGeometry(0.46, 1.12, 7, 1),
      modelMatrix: transform(new Vector3(0, 0.7, 0)),
      ramp: CLOAK_RAMP,
      pattern: 'cloth',
      group: 'player',
    }),
    meshFromGeometry({
      name: 'wanderer head',
      geometry: new IcosahedronGeometry(0.34, 0),
      modelMatrix: transform(new Vector3(0, 1.48, 0)),
      ramp: SKIN_RAMP,
      pattern: 'cloth',
      group: 'player',
    }),
    meshFromGeometry({
      name: 'wanderer lantern',
      geometry: new IcosahedronGeometry(0.17, 0),
      modelMatrix: transform(new Vector3(0.34, 0.94, -0.32)),
      ramp: LANTERN_RAMP,
      pattern: 'cloth',
      group: 'player',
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
    position: new Vector3(0, 0, 3.2),
    facing: 0,
  }
}

/**
 * Builds the drawable scene. The wanderer's body is left out in first person,
 * where the camera sits inside it, but their shadow still falls on the grass.
 */
export function createScene(
  world: WorldState,
  player: PlayerState,
  showPlayer = true,
): Scene {
  const playerTransform = new Matrix4()
    .makeRotationY(player.facing)
    .setPosition(player.position)

  const playerMeshes = showPlayer
    ? world.playerMeshes.map((mesh) => ({
        ...mesh,
        modelMatrix: playerTransform.clone().multiply(mesh.modelMatrix),
      }))
    : []

  // Blob shadows fall away from the light, keeping objects grounded.
  const offsetX = -world.light.directionToLight.x * 0.7
  const offsetZ = -world.light.directionToLight.z * 0.7

  return {
    meshes: [...world.staticMeshes, ...playerMeshes],
    shadows: [
      {
        x: world.tree.center.x + offsetX * 1.6,
        z: world.tree.center.z + offsetZ * 1.6,
        radius: 2.6,
        strength: 1,
      },
      {
        x: player.position.x + offsetX,
        z: player.position.z + offsetZ,
        radius: 0.85,
        strength: 0.9,
      },
    ],
  }
}
