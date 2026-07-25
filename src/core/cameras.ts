import { OrthographicCamera, PerspectiveCamera, Vector3 } from 'three'

import type {
  CameraState,
  PlayerState,
  RenderOptions,
  ViewMode,
} from './types.ts'

/** Cycle order used by the view toggle in both front ends. */
export const VIEW_MODES: readonly ViewMode[] = [
  'overhead',
  'isometric',
  'perspective',
]

const UP = new Vector3(0, 1, 0)
const PERSPECTIVE_OFFSET = new Vector3(7.2, 5.4, 8.8)

/**
 * A 45 degree yaw with a 30 degree pitch, the classic two-to-one dimetric
 * framing that pixel art has always called isometric.
 */
const ISOMETRIC_YAW = Math.PI / 4
const ISOMETRIC_PITCH = Math.PI / 6
const ISOMETRIC_DISTANCE = 22
const ISOMETRIC_OFFSET = new Vector3(
  Math.sin(ISOMETRIC_YAW) * Math.cos(ISOMETRIC_PITCH),
  Math.sin(ISOMETRIC_PITCH),
  Math.cos(ISOMETRIC_YAW) * Math.cos(ISOMETRIC_PITCH),
).multiplyScalar(ISOMETRIC_DISTANCE)

export function nextViewMode(mode: ViewMode): ViewMode {
  const index = VIEW_MODES.indexOf(mode)
  return VIEW_MODES[(index + 1) % VIEW_MODES.length]
}

/** Ground-plane basis for a camera that sits along `offset` from its target. */
function groundBasis(offset: Vector3): { forward: Vector3; right: Vector3 } {
  const forward = new Vector3(-offset.x, 0, -offset.z).normalize()
  const right = new Vector3().crossVectors(forward, UP).normalize()
  return { forward, right }
}

export function getMovementBasis(mode: ViewMode): {
  forward: Vector3
  right: Vector3
} {
  switch (mode) {
    case 'overhead':
      return { forward: new Vector3(0, 0, -1), right: new Vector3(1, 0, 0) }
    case 'isometric':
      return groundBasis(ISOMETRIC_OFFSET)
    case 'perspective':
      return groundBasis(PERSPECTIVE_OFFSET)
  }
}

function toCameraState(
  mode: ViewMode,
  camera: OrthographicCamera | PerspectiveCamera,
): CameraState {
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)

  return {
    mode,
    position: camera.position.clone(),
    viewMatrix: camera.matrixWorldInverse.clone(),
    projectionMatrix: camera.projectionMatrix.clone(),
  }
}

function createOrthographic(
  halfHeight: number,
  aspect: number,
  far: number,
): OrthographicCamera {
  return new OrthographicCamera(
    -halfHeight * aspect,
    halfHeight * aspect,
    halfHeight,
    -halfHeight,
    0.1,
    far,
  )
}

export function createCameraState(
  mode: ViewMode,
  player: PlayerState,
  { width, height }: RenderOptions,
): CameraState {
  const aspect = Math.max(0.1, width / Math.max(1, height))
  const playerTarget = player.position.clone().add(new Vector3(0, 0.85, 0))

  if (mode === 'overhead') {
    const camera = createOrthographic(7.6, aspect, 40)
    camera.position.copy(player.position).add(new Vector3(0, 18, 0))
    camera.up.set(0, 0, -1)
    camera.lookAt(player.position)
    return toCameraState(mode, camera)
  }

  if (mode === 'isometric') {
    const camera = createOrthographic(6.8, aspect, 70)
    camera.position.copy(playerTarget).add(ISOMETRIC_OFFSET)
    camera.lookAt(playerTarget)
    return toCameraState(mode, camera)
  }

  const camera = new PerspectiveCamera(52, aspect, 0.2, 55)
  const { forward } = getMovementBasis('perspective')
  camera.position.copy(playerTarget).add(PERSPECTIVE_OFFSET)
  camera.lookAt(playerTarget.clone().addScaledVector(forward, 1.25))
  return toCameraState(mode, camera)
}
