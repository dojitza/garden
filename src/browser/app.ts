import { createCameraState, isFirstPerson } from '../core/cameras.ts'
import {
  BROWSER_RENDER_INTERVAL_MS,
  FIXED_TIMESTEP_SECONDS,
} from '../core/config.ts'
import { renderPixelFrame } from '../core/render/pixelRenderer.ts'
import { stepSimulation } from '../core/simulation.ts'
import { createViewController } from '../core/view.ts'
import { createPlayerState, createScene, createWorld } from '../core/world.ts'
import { createDisplay } from './display.ts'
import { createBrowserInput } from './input.ts'

export function startBrowserApp(root: HTMLElement): () => void {
  root.innerHTML = `
    <main class="garden-shell">
      <section class="garden-stage" aria-label="Pixel art garden game" tabindex="0"></section>
      <div class="garden-hud">
        <div class="hud-plate hud-title">
          <p class="eyebrow">KOTARSKI.DEV / GARDEN</p>
          <h1>the quiet garden</h1>
        </div>
        <div class="hud-view">
          <button class="hud-plate view-toggle" type="button" aria-label="Switch camera view">
            <span class="view-toggle__label">view</span>
            <span data-view>overhead</span>
          </button>
          <div class="hud-plate hud-zoom">
            <span class="hud-zoom__label">zoom</span>
            <span data-zoom></span>
          </div>
        </div>
        <div class="hud-plate hud-controls">
          <span><kbd>WASD</kbd> wander</span>
          <span><kbd>SPACE</kbd> cycle view</span>
          <span><kbd>+</kbd><kbd>−</kbd> zoom</span>
        </div>
        <div class="hud-plate hud-coordinates" data-coordinates></div>
      </div>
    </main>
  `

  const stage = root.querySelector<HTMLElement>('.garden-stage')
  const toggleButton = root.querySelector<HTMLButtonElement>('.view-toggle')
  const viewLabel = root.querySelector<HTMLElement>('[data-view]')
  const zoomLabel = root.querySelector<HTMLElement>('[data-zoom]')
  const coordinates = root.querySelector<HTMLElement>('[data-coordinates]')

  if (!stage || !toggleButton || !viewLabel || !zoomLabel || !coordinates) {
    throw new Error('Garden UI failed to initialize.')
  }

  const display = createDisplay(stage)
  const world = createWorld()
  const player = createPlayerState()
  const view = createViewController()
  let accumulator = 0
  let previousTime = performance.now()
  let previousRenderTime = 0
  let animationFrame = 0

  const render = (): void => {
    const camera = createCameraState(view.settings, player, display.options)
    const frame = renderPixelFrame(
      createScene(world, player, !isFirstPerson(view.settings)),
      world,
      camera,
      display.options,
    )
    display.draw(frame)
    coordinates.textContent = `${player.position.x.toFixed(1)} : ${(-player.position.z).toFixed(1)}`
  }

  const updateViewLabel = (): void => {
    viewLabel.textContent = view.label()
    zoomLabel.textContent = view.zoomLabel()
    toggleButton.setAttribute(
      'aria-label',
      `Switch camera view, currently ${view.label()}`,
    )
  }

  const refresh = (): void => {
    updateViewLabel()
    render()
  }

  const cycleView = (): void => {
    view.cycleMode()
    refresh()
    stage.focus({ preventScroll: true })
  }

  const input = createBrowserInput({
    onCycleView: cycleView,
    onZoomIn: () => {
      view.zoomIn()
      refresh()
    },
    onZoomOut: () => {
      view.zoomOut()
      refresh()
    },
  })
  toggleButton.addEventListener('click', cycleView)

  const resize = (): void => {
    display.measure()
    render()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(stage)
  updateViewLabel()
  resize()
  stage.focus({ preventScroll: true })

  const tick = (time: number): void => {
    const elapsed = Math.min(0.1, (time - previousTime) / 1000)
    previousTime = time
    accumulator += elapsed
    let stepped = false

    while (accumulator >= FIXED_TIMESTEP_SECONDS) {
      const beforeX = player.position.x
      const beforeZ = player.position.z
      stepSimulation(
        player,
        input.state,
        FIXED_TIMESTEP_SECONDS,
        world,
        view.settings.mode,
      )
      stepped ||= beforeX !== player.position.x || beforeZ !== player.position.z
      accumulator -= FIXED_TIMESTEP_SECONDS
    }

    if (stepped && time - previousRenderTime >= BROWSER_RENDER_INTERVAL_MS) {
      render()
      previousRenderTime = time
    }

    animationFrame = requestAnimationFrame(tick)
  }

  animationFrame = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(animationFrame)
    resizeObserver.disconnect()
    input.destroy()
    display.destroy()
    toggleButton.removeEventListener('click', cycleView)
  }
}
