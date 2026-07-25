import { describe, expect, it } from 'vitest'

import { VIEW_MODES, ZOOM_LEVELS, isFirstPerson } from '../src/core/cameras.ts'
import { createViewController } from '../src/core/view.ts'

describe('view controller', () => {
  it('starts on the first view at a mid zoom step', () => {
    const view = createViewController()

    expect(view.settings.mode).toBe(VIEW_MODES[0])
    expect(view.settings.zoom).toBeGreaterThan(0)
    expect(view.settings.zoom).toBeLessThan(ZOOM_LEVELS[VIEW_MODES[0]] - 1)
  })

  it('cycles through the views and back to the start', () => {
    const view = createViewController()
    const seen = VIEW_MODES.map(() => {
      const mode = view.settings.mode
      view.cycleMode()
      return mode
    })

    expect(seen).toEqual(VIEW_MODES)
    expect(view.settings.mode).toBe(VIEW_MODES[0])
  })

  it('clamps zoom at both ends of a view', () => {
    const view = createViewController()

    for (let step = 0; step < 20; step += 1) view.zoomOut()
    expect(view.settings.zoom).toBe(0)

    for (let step = 0; step < 20; step += 1) view.zoomIn()
    expect(view.settings.zoom).toBe(ZOOM_LEVELS[view.settings.mode] - 1)
  })

  it('remembers the zoom step of each view', () => {
    const view = createViewController()

    view.zoomOut()
    const overheadZoom = view.settings.zoom

    view.cycleMode()
    view.zoomIn()
    const isometricZoom = view.settings.zoom
    expect(isometricZoom).not.toBe(overheadZoom)

    view.cycleMode()
    view.cycleMode()
    expect(view.settings.mode).toBe('overhead')
    expect(view.settings.zoom).toBe(overheadZoom)

    view.cycleMode()
    expect(view.settings.zoom).toBe(isometricZoom)
  })

  it('reaches first person by zooming all the way into the perspective view', () => {
    const view = createViewController('perspective')

    expect(isFirstPerson(view.settings)).toBe(false)

    for (let step = 0; step < ZOOM_LEVELS.perspective; step += 1) view.zoomIn()

    expect(isFirstPerson(view.settings)).toBe(true)
    expect(view.label()).toBe('first person')

    view.zoomOut()
    expect(isFirstPerson(view.settings)).toBe(false)
    expect(view.label()).toBe('perspective')
  })

  it('never reports first person for the orthographic views', () => {
    for (const mode of ['overhead', 'isometric'] as const) {
      const view = createViewController(mode)
      for (let step = 0; step < ZOOM_LEVELS[mode]; step += 1) view.zoomIn()

      expect(isFirstPerson(view.settings)).toBe(false)
      expect(view.label()).toBe(mode)
    }
  })

  it('reports the zoom step out of the available steps', () => {
    const view = createViewController('isometric')
    view.zoomOut()
    view.zoomOut()

    expect(view.zoomLabel()).toBe(`1/${ZOOM_LEVELS.isometric}`)

    view.zoomIn()
    expect(view.zoomLabel()).toBe(`2/${ZOOM_LEVELS.isometric}`)
  })
})
