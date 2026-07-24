import type { PixelFrame } from '../types.ts'

const UPPER_HALF_BLOCK = '\u2580'
const RESET = '\u001b[0m'

function colorKey(pixels: Uint8ClampedArray, index: number): number {
  const offset = index * 4
  return (pixels[offset] << 16) | (pixels[offset + 1] << 8) | pixels[offset + 2]
}

function truecolor(key: number, background: boolean): string {
  const r = (key >> 16) & 255
  const g = (key >> 8) & 255
  const b = key & 255
  return `\u001b[${background ? 48 : 38};2;${r};${g};${b}m`
}

/**
 * Encodes a frame as terminal rows. Each row draws two pixel rows with an upper
 * half block: the foreground paints the top pixel, the background the bottom.
 * Escapes are only emitted when a colour actually changes.
 */
export function frameToHalfBlocks(frame: PixelFrame): string[] {
  const rows: string[] = []

  for (let y = 0; y + 1 < frame.height; y += 2) {
    let row = ''
    let lastTop = -1
    let lastBottom = -1

    for (let x = 0; x < frame.width; x += 1) {
      const top = colorKey(frame.pixels, y * frame.width + x)
      const bottom = colorKey(frame.pixels, (y + 1) * frame.width + x)

      if (top !== lastTop) {
        row += truecolor(top, false)
        lastTop = top
      }
      if (bottom !== lastBottom) {
        row += truecolor(bottom, true)
        lastBottom = bottom
      }

      row += UPPER_HALF_BLOCK
    }

    rows.push(`${row}${RESET}`)
  }

  return rows
}
