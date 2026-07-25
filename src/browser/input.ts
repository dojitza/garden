import type { InputState } from '../core/types.ts'

const movementKeys: Record<string, keyof InputState | undefined> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'backward',
  ArrowDown: 'backward',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
}

export interface BrowserInput {
  state: InputState
  destroy: () => void
}

export interface BrowserInputHandlers {
  onCycleView: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

const zoomInKeys = new Set(['Equal', 'NumpadAdd', 'BracketRight'])
const zoomOutKeys = new Set(['Minus', 'NumpadSubtract', 'BracketLeft'])

export function createBrowserInput({
  onCycleView,
  onZoomIn,
  onZoomOut,
}: BrowserInputHandlers): BrowserInput {
  const state: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
  }

  const clear = (): void => {
    state.forward = false
    state.backward = false
    state.left = false
    state.right = false
  }

  const onKeyDown = (event: KeyboardEvent): void => {
    const movement = movementKeys[event.code]
    if (movement) {
      state[movement] = true
      event.preventDefault()
      return
    }

    if ((event.code === 'Space' || event.code === 'KeyV') && !event.repeat) {
      onCycleView()
      event.preventDefault()
      return
    }

    if (zoomInKeys.has(event.code)) {
      onZoomIn()
      event.preventDefault()
      return
    }

    if (zoomOutKeys.has(event.code)) {
      onZoomOut()
      event.preventDefault()
    }
  }

  const onKeyUp = (event: KeyboardEvent): void => {
    const movement = movementKeys[event.code]
    if (movement) {
      state[movement] = false
      event.preventDefault()
    }
  }

  const onWheel = (event: WheelEvent): void => {
    if (event.deltaY === 0) return
    if (event.deltaY < 0) onZoomIn()
    else onZoomOut()
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', clear)
  window.addEventListener('wheel', onWheel, { passive: true })
  document.addEventListener('visibilitychange', clear)

  return {
    state,
    destroy: () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clear)
      window.removeEventListener('wheel', onWheel)
      document.removeEventListener('visibilitychange', clear)
    },
  }
}
