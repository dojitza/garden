import process from 'node:process'
import readline from 'node:readline'

import {
  DEFAULT_CELL_ASPECT,
  FIXED_TIMESTEP_SECONDS,
  TERMINAL_RENDER_INTERVAL_MS,
} from '../core/config.ts'
import { createCameraState } from '../core/cameras.ts'
import { frameToText } from '../core/frame.ts'
import { renderAsciiFrame } from '../core/render/asciiRenderer.ts'
import { stepSimulation } from '../core/simulation.ts'
import type { InputState, ViewMode } from '../core/types.ts'
import {
  createPlayerState,
  createWorld,
  getSceneMeshes,
} from '../core/world.ts'

interface Keypress {
  ctrl?: boolean
  name?: string
}

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('The garden terminal client needs an interactive TTY.')
  process.exitCode = 1
} else {
  const world = createWorld()
  const player = createPlayerState()
  let mode: ViewMode = 'overhead'
  let closed = false

  readline.emitKeypressEvents(process.stdin)
  process.stdin.setRawMode(true)
  process.stdin.resume()
  process.stdout.write('\u001b[?1049h\u001b[?25l\u001b[2J')

  const cleanup = (): void => {
    if (closed) return
    closed = true
    clearInterval(renderTimer)
    process.stdin.setRawMode(false)
    process.stdin.pause()
    process.stdout.write('\u001b[?25h\u001b[?1049l')
  }

  const exit = (): void => {
    cleanup()
    process.exit(0)
  }

  const render = (): void => {
    const width = Math.max(36, Math.min(140, process.stdout.columns || 80))
    const height = Math.max(12, Math.min(60, (process.stdout.rows || 30) - 2))
    const options = { width, height, cellAspect: DEFAULT_CELL_ASPECT }
    const camera = createCameraState(mode, player, options)
    const frame = renderAsciiFrame(
      getSceneMeshes(world, player),
      world,
      camera,
      options,
    )
    const status = ` WASD/ARROWS wander  SPACE/V view  Q quit  |  ${mode}  |  ${player.position.x.toFixed(1)} : ${(-player.position.z).toFixed(1)}`
    process.stdout.write(
      `\u001b[H${frameToText(frame)}\u001b[J\n\u001b[7m${status.slice(0, width).padEnd(width)}\u001b[0m`,
    )
  }

  process.stdin.on('keypress', (_character: string, key: Keypress) => {
    if (key.ctrl && key.name === 'c') exit()
    if (key.name === 'q' || key.name === 'escape') exit()
    if (key.name === 'space' || key.name === 'v') {
      mode = mode === 'overhead' ? 'perspective' : 'overhead'
      render()
      return
    }

    const input: InputState = {
      forward: key.name === 'w' || key.name === 'up',
      backward: key.name === 's' || key.name === 'down',
      left: key.name === 'a' || key.name === 'left',
      right: key.name === 'd' || key.name === 'right',
    }

    if (input.forward || input.backward || input.left || input.right) {
      stepSimulation(player, input, FIXED_TIMESTEP_SECONDS * 6, world, mode)
      render()
    }
  })

  process.stdout.on('resize', render)
  process.on('SIGINT', exit)
  process.on('SIGTERM', exit)
  process.on('exit', cleanup)

  const renderTimer = setInterval(render, TERMINAL_RENDER_INTERVAL_MS)
  render()
}
