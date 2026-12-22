import type { Constellation, Point, SkyTask } from './types'

export interface SectorInfo {
  category: string
  constellationIds: string[]
  taskIds: string[]
  center: Point
  radius: number
}

export function dominantCategory(
  c: Constellation,
  taskById: Map<string, SkyTask>,
): string {
  const counts = new Map<string, number>()
  for (const id of c.taskIds) {
    const cat = taskById.get(id)?.areaName?.trim() || 'Sem categoria'
    counts.set(cat, (counts.get(cat) ?? 0) + 1)
  }
  let best = 'Sem categoria'
  let bestCount = -1
  for (const [cat, count] of counts) {
    if (count > bestCount || (count === bestCount && cat.localeCompare(best, 'pt-BR') < 0)) {
      best = cat
      bestCount = count
    }
  }
  return best
}

export function buildCategorySectors(
  constellations: Constellation[],
  taskById: Map<string, SkyTask>,
  sectorSpacing = 1480,
): {
  sectors: SectorInfo[]
  categoryByConstellationId: Map<string, string>
} {
  const byCategory = new Map<string, Constellation[]>()

  for (const c of constellations) {
    const cat = dominantCategory(c, taskById)
    if (!byCategory.has(cat)) byCategory.set(cat, [])
    byCategory.get(cat)!.push(c)
  }

  const categories = [...byCategory.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const cols = Math.max(1, Math.ceil(Math.sqrt(categories.length)))

  const sectors: SectorInfo[] = []
  const categoryByConstellationId = new Map<string, string>()

  categories.forEach((category, idx) => {
    const col = idx % cols
    const row = Math.floor(idx / cols)
    const list = byCategory.get(category) ?? []
    const taskIds = list.flatMap((c) => c.taskIds)

    for (const c of list) {
      categoryByConstellationId.set(c.id, category)
    }

    sectors.push({
      category,
      constellationIds: list.map((c) => c.id),
      taskIds,
      center: {
        x: (col + 0.5) * sectorSpacing,
        y: (row + 0.5) * sectorSpacing,
      },
      radius: Math.min(540, 260 + taskIds.length * 28),
    })
  })

  return { sectors, categoryByConstellationId }
}