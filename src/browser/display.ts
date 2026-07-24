import type { PixelFrame, RenderOptions } from '../core/types.ts'

const MIN_WIDTH = 112
const MAX_WIDTH = 300
const MIN_HEIGHT = 76
const MAX_HEIGHT = 190
const MIN_SCALE = 2
const MAX_SCALE = 6

export interface Display {
  /** Art resolution that the renderer should draw at. */
  readonly options: RenderOptions
  measure: () => RenderOptions
  draw: (frame: PixelFrame) => void
  destroy: () => void
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Owns a small canvas that is upscaled by an integer factor with CSS, so every
 * art pixel stays a crisp square block.
 */
export function createDisplay(container: HTMLElement): Display {
  const canvas = document.createElement('canvas')
  canvas.className = 'garden-canvas'
  canvas.setAttribute('role', 'img')
  canvas.setAttribute(
    'aria-label',
    'A pixel-art garden with a tree and a wanderer',
  )
  container.append(canvas)

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('This browser cannot provide a 2D canvas context.')
  }
  context.imageSmoothingEnabled = false

  const options: RenderOptions = { width: MIN_WIDTH, height: MIN_HEIGHT }

  const measure = (): RenderOptions => {
    const boxWidth = Math.max(1, container.clientWidth)
    const boxHeight = Math.max(1, container.clientHeight)
    const scale = clamp(
      Math.max(
        Math.ceil(boxWidth / MAX_WIDTH),
        Math.ceil(boxHeight / MAX_HEIGHT),
        MIN_SCALE,
      ),
      MIN_SCALE,
      MAX_SCALE,
    )

    options.width = clamp(Math.floor(boxWidth / scale), MIN_WIDTH, MAX_WIDTH)
    options.height = clamp(
      Math.floor(boxHeight / scale),
      MIN_HEIGHT,
      MAX_HEIGHT,
    )

    canvas.width = options.width
    canvas.height = options.height
    context.imageSmoothingEnabled = false
    canvas.style.width = `${options.width * scale}px`
    canvas.style.height = `${options.height * scale}px`

    return options
  }

  const draw = (frame: PixelFrame): void => {
    if (frame.width !== canvas.width || frame.height !== canvas.height) return
    context.putImageData(
      new ImageData(frame.pixels, frame.width, frame.height),
      0,
      0,
    )
  }

  measure()

  return {
    options,
    measure,
    draw,
    destroy: () => canvas.remove(),
  }
}
