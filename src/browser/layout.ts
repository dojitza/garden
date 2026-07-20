import { DEFAULT_CELL_ASPECT } from '../core/config.ts'
import type { RenderOptions } from '../core/types.ts'

const MIN_COLUMNS = 36
const MAX_COLUMNS = 140
const MIN_ROWS = 20
const MAX_ROWS = 64

export function measureAsciiGrid(container: HTMLElement): RenderOptions {
  const probe = document.createElement('span')
  probe.className = 'cell-probe'
  probe.textContent = 'MMMMMMMMMM'
  container.append(probe)
  const bounds = probe.getBoundingClientRect()
  probe.remove()

  const characterWidth = Math.max(1, bounds.width / 10)
  const characterHeight = Math.max(1, bounds.height)
  const width = Math.max(
    MIN_COLUMNS,
    Math.min(MAX_COLUMNS, Math.floor(container.clientWidth / characterWidth)),
  )
  const height = Math.max(
    MIN_ROWS,
    Math.min(MAX_ROWS, Math.floor(container.clientHeight / characterHeight)),
  )

  return {
    width,
    height,
    cellAspect: Number.isFinite(characterWidth / characterHeight)
      ? characterWidth / characterHeight
      : DEFAULT_CELL_ASPECT,
  }
}
