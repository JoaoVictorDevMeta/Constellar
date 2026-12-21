import { describe, expect, it } from 'vitest'
import { getMockSkyGraph } from '@/lib/mock/sky-tasks'
import { SKY_LAYOUT } from './config'
import { buildConstellations } from './graph'
import { layoutConstellations, responsiveScale } from './layout'
import type { Point } from './types'

const SIZE = { width: 1280, height: 800 }
const NOW = Date.UTC(2026, 11, 20)
const { tasks, links } = getMockSkyGraph(NOW)
const constellations = buildConstellations(tasks, links)

const px = (p: Point, s = SIZE) => ({ x: p.x * s.width, y: p.y * s.height })
const d = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

describe('buildConstellations', () => {
  it('liga tasks conexas e deixa as soltas sozinhas', () => {
    const sizes = constellations.map((c) => c.taskIds.length).sort((a, b) => b - a)
    expect(sizes.slice(0, 5)).toEqual([6, 5, 4, 3, 2])
    expect(sizes.filter((n) => n === 1)).toHaveLength(7)
    expect(constellations.reduce((n, c) => n + c.taskIds.length, 0)).toBe(tasks.length)
  })

  it('ignora ligações inválidas e duplicadas', () => {
    const c = buildConstellations(
      [tasks[0], tasks[1]],
      [
        { from: tasks[0].id, to: tasks[1].id },
        { from: tasks[1].id, to: tasks[0].id },
        { from: tasks[0].id, to: 'inexistente' },
        { from: tasks[0].id, to: tasks[0].id },
      ],
    )
    expect(c).toHaveLength(1)
    expect(c[0].edges).toHaveLength(1)
  })
})

describe('layoutConstellations', () => {
  const layout = layoutConstellations(constellations, SIZE)

  it('posiciona todas as tasks dentro da tela', () => {
    expect(Object.keys(layout)).toHaveLength(tasks.length)
    for (const p of Object.values(layout)) {
      expect(p.x).toBeGreaterThan(0)
      expect(p.x).toBeLessThan(1)
      expect(p.y).toBeGreaterThan(0)
      expect(p.y).toBeLessThan(1)
    }
  })

  it('mantém distância mínima entre qualquer par de estrelas', () => {
    const k = responsiveScale(SIZE)
    const pts = Object.values(layout).map((p) => px(p))
    let min = Infinity
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) min = Math.min(min, d(pts[i], pts[j]))
    expect(min).toBeGreaterThanOrEqual(SKY_LAYOUT.minStarDistance * k * 0.6)
  })

  it('é determinístico', () => {
    expect(layoutConstellations(constellations, SIZE)).toEqual(layout)
  })

  it('preserva posições fixas e encaixa só o que é novo', () => {
    const kept = Object.fromEntries(Object.entries(layout).filter(([id]) => id !== 't27' && id !== 't26'))
    const next = layoutConstellations(constellations, SIZE, kept)
    for (const [id, p] of Object.entries(kept)) expect(next[id]).toEqual(p)
    const added = [next['t26'], next['t27']].map((p) => px(p))
    for (const a of added) for (const [id, p] of Object.entries(kept)) {
      expect(d(a, px(p)), `${id}`).toBeGreaterThan(SKY_LAYOUT.minStarDistance * responsiveScale(SIZE) * 0.6)
    }
  })

  it('funciona em tela pequena', () => {
    const phone = { width: 390, height: 780 }
    const l = layoutConstellations(constellations, phone)
    expect(Object.keys(l)).toHaveLength(tasks.length)
  })
})
