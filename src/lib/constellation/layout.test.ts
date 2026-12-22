import { describe, expect, it } from 'vitest'
import { getMockSkyGraph } from '@/lib/mock/sky-tasks'
import { buildConstellations } from './graph'
import { computeWorldSize, layoutConstellations } from './layout'

const NOW = Date.UTC(2026, 11, 20)
const { tasks, links } = getMockSkyGraph(NOW)
const constellations = buildConstellations(tasks, links)
const world = computeWorldSize(constellations)

describe('layoutConstellations (px do mundo)', () => {
  const layout = layoutConstellations(constellations, world)

  it('é determinístico e preserva posições fixas', () => {
    expect(layoutConstellations(constellations, world)).toEqual(layout)
    const kept = Object.fromEntries(Object.entries(layout).slice(0, 10))
    const next = layoutConstellations(constellations, world, kept)
    for (const [id, p] of Object.entries(kept)) expect(next[id]).toEqual(p)
  })

  it('cresce o mundo sem mover estrelas existentes', () => {
    const bigger = { width: world.width + 1200, height: world.height + 800 }
    const next = layoutConstellations(constellations, bigger, layout)
    for (const [id, p] of Object.entries(layout)) expect(next[id]).toEqual(p)
  })
})