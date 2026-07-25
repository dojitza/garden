import {
  VIEW_MODES,
  ZOOM_LEVELS,
  isFirstPerson,
  nextViewMode,
} from './cameras.ts'
import type { ViewSettings } from './cameras.ts'
import type { ViewMode } from './types.ts'

/** Opening zoom step for each view. */
const DEFAULT_ZOOM: Record<ViewMode, number> = {
  overhead: 2,
  isometric: 2,
  perspective: 1,
}

export interface ViewController {
  /** Live settings object; it is mutated in place rather than replaced. */
  readonly settings: ViewSettings
  cycleMode: () => void
  zoomIn: () => void
  zoomOut: () => void
  /** Human readable name of the current view. */
  label: () => string
  /** Current step out of the available steps, such as `2/4`. */
  zoomLabel: () => string
}

/**
 * Owns the current view and remembers a zoom step per mode, so cycling back to
 * a view returns you to the framing you left it at. Shared by both front ends.
 */
export function createViewController(
  initial: ViewMode = VIEW_MODES[0],
): ViewController {
  const zooms: Record<ViewMode, number> = { ...DEFAULT_ZOOM }
  const settings: ViewSettings = { mode: initial, zoom: zooms[initial] }

  const applyZoom = (step: number): void => {
    const limit = ZOOM_LEVELS[settings.mode] - 1
    zooms[settings.mode] = Math.min(
      limit,
      Math.max(0, zooms[settings.mode] + step),
    )
    settings.zoom = zooms[settings.mode]
  }

  return {
    settings,
    cycleMode: () => {
      settings.mode = nextViewMode(settings.mode)
      settings.zoom = zooms[settings.mode]
    },
    zoomIn: () => applyZoom(1),
    zoomOut: () => applyZoom(-1),
    label: () => (isFirstPerson(settings) ? 'first person' : settings.mode),
    zoomLabel: () => `${settings.zoom + 1}/${ZOOM_LEVELS[settings.mode]}`,
  }
}
