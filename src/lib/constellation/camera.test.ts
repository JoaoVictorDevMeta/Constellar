import { describe, expect, it } from 'vitest'
import {
  centerCamera,
  clampCamera,
  ensureVisible,
  fitBounds,
  NO_INSETS,
  screenToWorld,
  viewCenter,
  zoomAt,
  type Insets,
} from './camera'

const WORLD = { width: 5200, height: 3400 }
const VIEWPORT = { width: 1440, height: 900 }
const INSETS: Insets = { left: 340, right: 390, top: 96, bottom: 64 }

describe('camera invariants', () => {
  it('centerCamera + viewCenter devolvem o mesmo ponto com insets em vários zooms', () => {
    const pt = { x: 2400, y: 1500 }
    for (const zoom of [0.3, 1, 1.6]) {
      const cam = centerCamera(pt, zoom, VIEWPORT, INSETS)
      const vc = viewCenter(cam, VIEWPORT, INSETS)
      expect(vc.x).toBeCloseTo(pt.x, 3)
      expect(vc.y).toBeCloseTo(pt.y, 3)
    }
  })

  it('zoomAt mantém o ponto sob o cursor fixo', () => {
    const cam = { x: 400, y: 250, zoom: 0.8 }
    const cursor = { x: 640, y: 410 }
    const before = screenToWorld(cam, cursor)
    const next = zoomAt(cam, 1.35, cursor)
    const after = screenToWorld(next, cursor)
    expect(after.x).toBeCloseTo(before.x, 4)
    expect(after.y).toBeCloseTo(before.y, 4)
  })

  it('fitBounds enquadra a caixa e usa maxZoom para 1 estrela', () => {
    const single = { left: 1000, top: 1000, right: 1000, bottom: 1000 }
    const camSingle = fitBounds(single, VIEWPORT, INSETS, { maxZoom: 1.15 })
    expect(camSingle.zoom).toBeLessThanOrEqual(1.15)
    const vc = viewCenter(camSingle, VIEWPORT, INSETS)
    expect(vc.x).toBeCloseTo(1000, 1)
    expect(vc.y).toBeCloseTo(1000, 1)
  })

  it('clampCamera respeita zoom mínimo e limites com insets', () => {
    const clamped = clampCamera({ x: -9999, y: -9999, zoom: 0.01 }, WORLD, VIEWPORT, INSETS)
    expect(clamped.zoom).toBeGreaterThanOrEqual(0.1)
    expect(clamped.x).toBeGreaterThanOrEqual(-INSETS.left / clamped.zoom)
    expect(clamped.y).toBeGreaterThanOrEqual(-INSETS.top / clamped.zoom)
  })

  it('ensureVisible não mexe se já visível e encaixa na margem quando fora', () => {
    const cam = centerCamera({ x: 1000, y: 1000 }, 1, VIEWPORT, NO_INSETS)
    const same = ensureVisible(cam, { x: 1000, y: 1000 }, VIEWPORT, NO_INSETS, 60)
    expect(same).toEqual(cam)

    const moved = ensureVisible(cam, { x: 2500, y: 1000 }, VIEWPORT, NO_INSETS, 60)
    const sx = (2500 - moved.x) * moved.zoom
    expect(sx).toBeCloseTo(VIEWPORT.width - 60, 2)
  })
})