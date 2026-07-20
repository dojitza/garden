import { OrthographicCamera, PerspectiveCamera, Vector3 } from 'three'

import type {
  CameraState,
  PlayerState,
  RenderOptions,
  ViewMode,
} from './types.ts'

const PERSPECTIVE_OFFSET = new Vector3(7.2, 5.4, 8.8)

export function getMovementBasis(mode: ViewMode): {
  forward: Vector3
  right: Vector3
} {
  if (mode === 'overhead') {
    return {
      forward: new Vector3(0, 0, -1),
      right: new Vector3(1, 0, 0),
    }
  }

  const forward = new Vector3(
    -PERSPECTIVE_OFFSET.x,
    0,
    -PERSPECTIVE_OFFSET.z,
  ).normalize()
  const right = new Vector3()
    .crossVectors(forward, new Vector3(0, 1, 0))
    .normalize()
  return { forward, right }
}

export function createCameraState(
  mode: ViewMode,
  player: PlayerState,
  { width, height, cellAspect }: RenderOptions,
): CameraState {
  const aspect = Math.max(0.1, (width * cellAspect) / Math.max(1, height))
  const playerTarget = player.position.clone().add(new Vector3(0, 0.85, 0))

  if (mode === 'overhead') {
    const halfHeight = 8.6
    const camera = new OrthographicCamera(
      -halfHeight * aspect,
      halfHeight * aspect,
      halfHeight,
      -halfHeight,
      0.1,
      40,
    )
    camera.position.copy(player.position).add(new Vector3(0, 18, 0))
    camera.up.set(0, 0, -1)
    camera.lookAt(player.position)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)

    return {
      mode,
      position: camera.position.clone(),
      viewMatrix: camera.matrixWorldInverse.clone(),
      projectionMatrix: camera.projectionMatrix.clone(),
    }
  }

  const camera = new PerspectiveCamera(52, aspect, 0.2, 55)
  const { forward } = getMovementBasis('perspective')
  camera.position.copy(playerTarget).add(PERSPECTIVE_OFFSET)
  camera.lookAt(playerTarget.clone().addScaledVector(forward, 1.25))
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)

  return {
    mode,
    position: camera.position.clone(),
    viewMatrix: camera.matrixWorldInverse.clone(),
    projectionMatrix: camera.projectionMatrix.clone(),
  }
}
