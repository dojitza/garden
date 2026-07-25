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
const EYE_HEIGHT = 1.62

/** Zoom steps per view, ordered from the widest framing to the closest. */
const OVERHEAD_HALF_HEIGHTS = [12, 9.6, 7.6, 5.6]
const ISOMETRIC_HALF_HEIGHTS = [11, 8.6, 6.8, 5]
/** Scales for the trailing offset. First person sits one step past the last. */
const PERSPECTIVE_SCALES = [1.55, 1, 0.62]

export const ZOOM_LEVELS: Record<ViewMode, number> = {
  overhead: OVERHEAD_HALF_HEIGHTS.length,
  isometric: ISOMETRIC_HALF_HEIGHTS.length,
  perspective: PERSPECTIVE_SCALES.length + 1,
}

export interface ViewSettings {
  mode: ViewMode
  /** Index into the mode's zoom steps: 0 is the widest framing. */
  zoom: number
}

/** First person is simply the closest step of the perspective view. */
export function isFirstPerson({ mode, zoom }: ViewSettings): boolean {
  return mode === 'perspective' && zoom >= PERSPECTIVE_SCALES.length
}

export function nextViewMode(mode: ViewMode): ViewMode {
  const index = VIEW_MODES.indexOf(mode)
  return VIEW_MODES[(index + 1) % VIEW_MODES.length]
}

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

/** Unit vector the wanderer is currently facing. */
export function getFacingDirection(player: PlayerState): Vector3 {
  return new Vector3(Math.sin(player.facing), 0, -Math.cos(player.facing))
}

function clampZoom(mode: ViewMode, zoom: number): number {
  return Math.min(ZOOM_LEVELS[mode] - 1, Math.max(0, Math.floor(zoom)))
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
  view: ViewSettings,
  player: PlayerState,
  { width, height }: RenderOptions,
): CameraState {
  const aspect = Math.max(0.1, width / Math.max(1, height))
  const playerTarget = player.position.clone().add(new Vector3(0, 0.85, 0))
  const zoom = clampZoom(view.mode, view.zoom)

  if (view.mode === 'overhead') {
    const camera = createOrthographic(OVERHEAD_HALF_HEIGHTS[zoom], aspect, 40)
    camera.position.copy(player.position).add(new Vector3(0, 18, 0))
    camera.up.set(0, 0, -1)
    camera.lookAt(player.position)
    return toCameraState(view.mode, camera)
  }

  if (view.mode === 'isometric') {
    const camera = createOrthographic(ISOMETRIC_HALF_HEIGHTS[zoom], aspect, 70)
    camera.position.copy(playerTarget).add(ISOMETRIC_OFFSET)
    camera.lookAt(playerTarget)
    return toCameraState(view.mode, camera)
  }

  if (isFirstPerson({ mode: view.mode, zoom })) {
    const camera = new PerspectiveCamera(66, aspect, 0.12, 60)
    const eye = player.position.clone().add(new Vector3(0, EYE_HEIGHT, 0))
    camera.position.copy(eye)
    camera.lookAt(eye.clone().add(getFacingDirection(player)))
    return toCameraState(view.mode, camera)
  }

  const camera = new PerspectiveCamera(52, aspect, 0.2, 55)
  const { forward } = getMovementBasis('perspective')
  camera.position
    .copy(playerTarget)
    .addScaledVector(PERSPECTIVE_OFFSET, PERSPECTIVE_SCALES[zoom])
  camera.lookAt(playerTarget.clone().addScaledVector(forward, 1.25))
  return toCameraState(view.mode, camera)
}
