import type { Constellation, SkyLink, SkyTask } from './types'

/**
 * Agrupa as tasks em constelações (componentes conexos do grafo de ligações).
 * Task sem ligação = constelação própria. Determinístico (ordenado por id).
 */
export function buildConstellations(
  tasks: readonly SkyTask[],
  links: readonly SkyLink[],
): Constellation[] {
  const known = new Set(tasks.map((t) => t.id))
  const adjacency = new Map<string, string[]>()
  for (const id of known) adjacency.set(id, [])

  const seenEdges = new Set<string>()
  const edges: SkyLink[] = []
  for (const link of links) {
    if (link.from === link.to || !known.has(link.from) || !known.has(link.to)) continue
    const key = link.from < link.to ? `${link.from}|${link.to}` : `${link.to}|${link.from}`
    if (seenEdges.has(key)) continue
    seenEdges.add(key)
    edges.push(link)
    adjacency.get(link.from)!.push(link.to)
    adjacency.get(link.to)!.push(link.from)
  }

  const visited = new Set<string>()
  const result: Constellation[] = []

  for (const rootId of [...known].sort()) {
    if (visited.has(rootId)) continue

    const order: string[] = []
    const queue = [rootId]
    visited.add(rootId)
    while (queue.length > 0) {
      const id = queue.shift()!
      order.push(id)
      for (const next of [...adjacency.get(id)!].sort()) {
        if (visited.has(next)) continue
        visited.add(next)
        queue.push(next)
      }
    }

    const members = new Set(order)
    result.push({
      id: rootId,
      taskIds: order,
      edges: edges.filter((e) => members.has(e.from)),
    })
  }

  return result
}
