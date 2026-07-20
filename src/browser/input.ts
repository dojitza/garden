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

export function createBrowserInput(onToggleView: () => void): BrowserInput {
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
      onToggleView()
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

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', clear)
  document.addEventListener('visibilitychange', clear)

  return {
    state,
    destroy: () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clear)
      document.removeEventListener('visibilitychange', clear)
    },
  }
}
