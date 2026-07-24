import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { FIXED_TIMESTEP_SECONDS } from '../src/core/config.ts'
import { stepSimulation } from '../src/core/simulation.ts'
import { createBrowserInput } from '../src/browser/input.ts'
import { createPlayerState, createWorld } from '../src/core/world.ts'

type Listener = (event: unknown) => void

const listeners = new Map<string, Set<Listener>>()

function addEventListener(type: string, listener: Listener): void {
  const existing = listeners.get(type) ?? new Set<Listener>()
  existing.add(listener)
  listeners.set(type, existing)
}

function removeEventListener(type: string, listener: Listener): void {
  listeners.get(type)?.delete(listener)
}

function emit(type: string, event: Record<string, unknown> = {}): void {
  for (const listener of listeners.get(type) ?? []) {
    listener({ preventDefault: () => undefined, ...event })
  }
}

function countListeners(): number {
  let total = 0
  for (const set of listeners.values()) total += set.size
  return total
}

const fakeGlobal = { addEventListener, removeEventListener }

beforeEach(() => {
  listeners.clear()
  Object.assign(globalThis, { window: fakeGlobal, document: fakeGlobal })
})

afterEach(() => {
  delete (globalThis as Record<string, unknown>).window
  delete (globalThis as Record<string, unknown>).document
})

describe('browser input', () => {
  it('maps both WASD and the arrow keys onto movement', () => {
    const input = createBrowserInput(() => undefined)

    emit('keydown', { code: 'KeyW' })
    emit('keydown', { code: 'ArrowRight' })
    expect(input.state).toEqual({
      forward: true,
      backward: false,
      left: false,
      right: true,
    })

    emit('keyup', { code: 'KeyW' })
    expect(input.state.forward).toBe(false)
    expect(input.state.right).toBe(true)

    input.destroy()
  })

  it('walks the player while a movement key is held', () => {
    const world = createWorld()
    const player = createPlayerState()
    const start = player.position.clone()
    const input = createBrowserInput(() => undefined)

    emit('keydown', { code: 'KeyD' })
    for (let frame = 0; frame < 30; frame += 1) {
      stepSimulation(
        player,
        input.state,
        FIXED_TIMESTEP_SECONDS,
        world,
        'overhead',
      )
    }

    expect(player.position.x).toBeGreaterThan(start.x + 1)
    input.destroy()
  })

  it('toggles the view once per press and ignores auto-repeat', () => {
    let toggles = 0
    const input = createBrowserInput(() => (toggles += 1))

    emit('keydown', { code: 'Space' })
    emit('keydown', { code: 'Space', repeat: true })
    emit('keydown', { code: 'KeyV' })

    expect(toggles).toBe(2)
    input.destroy()
  })

  it('releases held keys when the window loses focus', () => {
    const input = createBrowserInput(() => undefined)

    emit('keydown', { code: 'KeyW' })
    emit('blur')

    expect(input.state.forward).toBe(false)
    input.destroy()
  })

  it('removes every listener when destroyed', () => {
    const input = createBrowserInput(() => undefined)
    expect(countListeners()).toBeGreaterThan(0)

    input.destroy()
    expect(countListeners()).toBe(0)
  })
})
