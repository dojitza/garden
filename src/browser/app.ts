import {
  BROWSER_RENDER_INTERVAL_MS,
  DEFAULT_CELL_ASPECT,
  FIXED_TIMESTEP_SECONDS,
} from '../core/config.ts'
import { createCameraState } from '../core/cameras.ts'
import { frameToText } from '../core/frame.ts'
import { renderAsciiFrame } from '../core/render/asciiRenderer.ts'
import { stepSimulation } from '../core/simulation.ts'
import type { RenderOptions, ViewMode } from '../core/types.ts'
import {
  createPlayerState,
  createWorld,
  getSceneMeshes,
} from '../core/world.ts'
import { createBrowserInput } from './input.ts'
import { measureAsciiGrid } from './layout.ts'

export function startBrowserApp(root: HTMLElement): () => void {
  root.innerHTML = `
    <main class="garden-shell">
      <header class="garden-header">
        <div>
          <p class="eyebrow">KOTARSKI.DEV / GARDEN</p>
          <h1>the quiet garden</h1>
        </div>
        <button class="view-toggle" type="button" aria-label="Switch camera view">
          <span class="view-toggle__label">view</span>
          <span data-view>overhead</span>
        </button>
      </header>
      <section class="garden-stage" aria-label="ASCII garden game" tabindex="0">
        <pre class="ascii-canvas" aria-live="off" aria-label="The garden rendered in ASCII"></pre>
        <div class="garden-vignette" aria-hidden="true"></div>
      </section>
      <footer class="garden-footer">
        <span><kbd>WASD</kbd> wander</span>
        <span><kbd>SPACE</kbd> change view</span>
        <span class="coordinates" data-coordinates></span>
      </footer>
    </main>
  `

  const stage = root.querySelector<HTMLElement>('.garden-stage')
  const output = root.querySelector<HTMLElement>('.ascii-canvas')
  const toggleButton = root.querySelector<HTMLButtonElement>('.view-toggle')
  const viewLabel = root.querySelector<HTMLElement>('[data-view]')
  const coordinates = root.querySelector<HTMLElement>('[data-coordinates]')

  if (!stage || !output || !toggleButton || !viewLabel || !coordinates) {
    throw new Error('Garden UI failed to initialize.')
  }

  const world = createWorld()
  const player = createPlayerState()
  let mode: ViewMode = 'overhead'
  let renderOptions: RenderOptions = {
    width: 80,
    height: 40,
    cellAspect: DEFAULT_CELL_ASPECT,
  }
  let needsRender = true
  let accumulator = 0
  let previousTime = performance.now()
  let previousRenderTime = 0
  let animationFrame = 0

  const updateViewLabel = (): void => {
    viewLabel.textContent = mode === 'overhead' ? 'overhead' : 'perspective'
    toggleButton.setAttribute('aria-pressed', String(mode === 'perspective'))
  }

  const toggleView = (): void => {
    mode = mode === 'overhead' ? 'perspective' : 'overhead'
    updateViewLabel()
    needsRender = true
    stage.focus({ preventScroll: true })
  }

  const input = createBrowserInput(toggleView)
  toggleButton.addEventListener('click', toggleView)

  const resize = (): void => {
    renderOptions = measureAsciiGrid(stage)
    needsRender = true
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(stage)
  resize()
  updateViewLabel()
  stage.focus({ preventScroll: true })

  const render = (): void => {
    const camera = createCameraState(mode, player, renderOptions)
    const frame = renderAsciiFrame(
      getSceneMeshes(world, player),
      world,
      camera,
      renderOptions,
    )
    output.textContent = frameToText(frame)
    coordinates.textContent = `${player.position.x.toFixed(1)} : ${(-player.position.z).toFixed(1)}`
    needsRender = false
  }

  const tick = (time: number): void => {
    const elapsed = Math.min(0.1, (time - previousTime) / 1000)
    previousTime = time
    accumulator += elapsed
    let stepped = false

    while (accumulator >= FIXED_TIMESTEP_SECONDS) {
      const beforeX = player.position.x
      const beforeZ = player.position.z
      stepSimulation(player, input.state, FIXED_TIMESTEP_SECONDS, world, mode)
      stepped ||= beforeX !== player.position.x || beforeZ !== player.position.z
      accumulator -= FIXED_TIMESTEP_SECONDS
    }

    if (
      (needsRender || stepped) &&
      time - previousRenderTime >= BROWSER_RENDER_INTERVAL_MS
    ) {
      render()
      previousRenderTime = time
    }

    animationFrame = requestAnimationFrame(tick)
  }

  render()
  animationFrame = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(animationFrame)
    resizeObserver.disconnect()
    input.destroy()
    toggleButton.removeEventListener('click', toggleView)
  }
}
