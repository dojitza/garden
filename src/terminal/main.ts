import process from 'node:process'
import readline from 'node:readline'

import { FIXED_TIMESTEP_SECONDS } from '../core/config.ts'
import { createCameraState } from '../core/cameras.ts'
import { frameToHalfBlocks } from '../core/render/halfBlock.ts'
import { renderPixelFrame } from '../core/render/pixelRenderer.ts'
import { stepSimulation } from '../core/simulation.ts'
import type { InputState, ViewMode } from '../core/types.ts'
import { createPlayerState, createScene, createWorld } from '../core/world.ts'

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
    process.stdin.setRawMode(false)
    process.stdin.pause()
    process.stdout.write('\u001b[?25h\u001b[?1049l')
  }

  const exit = (): void => {
    cleanup()
    process.exit(0)
  }

  const render = (): void => {
    // Every terminal row draws two pixel rows, so art pixels stay square.
    const width = Math.max(40, Math.min(160, process.stdout.columns || 80))
    const rows = Math.max(12, Math.min(56, (process.stdout.rows || 30) - 1))
    const options = { width, height: rows * 2 }
    const camera = createCameraState(mode, player, options)
    const frame = renderPixelFrame(
      createScene(world, player),
      world,
      camera,
      options,
    )
    const status = ` WASD/ARROWS wander  SPACE/V view  Q quit  |  ${mode}  |  ${player.position.x.toFixed(1)} : ${(-player.position.z).toFixed(1)}`
    process.stdout.write(
      `\u001b[H${frameToHalfBlocks(frame).join('\n')}\u001b[J\n\u001b[7m${status.slice(0, width).padEnd(width)}\u001b[0m`,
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

  render()
}
