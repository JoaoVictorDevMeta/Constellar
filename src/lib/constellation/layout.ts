import { SKY_LAYOUT, type LayoutConfig } from './config'
import { createRng, range, type Rng } from './random'
import type { Bounds, Constellation, Point, Size } from './types'

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

const ccw = (a: Point, b: Point, c: Point) =>
  (c.y - a.y) * (b.x - a.x) - (b.y - a.y) * (c.x - a.x)

function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  return ccw(a, c, d) * ccw(b, c, d) < 0 && ccw(a, b, c) * ccw(a, b, d) < 0
}

function pointToSegmentDist(p: Point, a: Point, b: Point): number {
  const vx = b.x - a.x
  const vy = b.y - a.y
  const lenSq = vx * vx + vy * vy
  if (lenSq === 0) return dist(p, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq))
  return dist(p, { x: a.x + t * vx, y: a.y + t * vy })
}

function boxGapBetween(a: Bounds, b: Bounds): number {
  const dx = Math.max(0, b.left - a.right, a.left - b.right)
  const dy = Math.max(0, b.top - a.bottom, a.top - b.bottom)
  if (dx === 0 && dy === 0) return -1
  return Math.hypot(dx, dy)
}

export function computeWorldSize(
  constellations: readonly Constellation[],
  cfg: LayoutConfig = SKY_LAYOUT,
): Size {
  const count = Math.max(1, constellations.length)
  const avgDiam = 460
  const areaPerConstellation = Math.PI * Math.pow(avgDiam / 2 + cfg.constellationGap / 2, 2)
  const totalArea = (count * areaPerConstellation) / Math.max(0.05, cfg.worldPacking)
  const side = Math.sqrt(totalArea)
  const width = Math.max(cfg.worldMin.width, Math.ceil(side * 1.25 + cfg.worldPadding * 2))
  const height = Math.max(cfg.worldMin.height, Math.ceil(side * 0.8 + cfg.worldPadding * 2))
  return { width, height }
}

export function responsiveScale(size: Size, cfg: LayoutConfig = SKY_LAYOUT): number {
  const s = Math.min(size.width, size.height) / cfg.referenceSize
  return Math.min(cfg.maxScale, Math.max(cfg.minScale, s))
}

export function layoutConstellations(
  constellations: readonly Constellation[],
  size: Size,
  fixed: Readonly<Record<string, Point>> = {},
  overrides: Partial<LayoutConfig> = {},
  hint?: Point,
): Record<string, Point> {
  const cfg: LayoutConfig = { ...SKY_LAYOUT, ...overrides }
  const { width, height } = size
  if (width <= 0 || height <= 0) return {}

  const k = responsiveScale(size, cfg)
  const minStar = cfg.minStarDistance * k
  const gap = cfg.constellationGap * k
  const segMinDist = gap * cfg.segmentGapRatio
  const linkMin = cfg.linkDistance.min * k
  const linkMax = cfg.linkDistance.max * k

  const bounds: Bounds = {
    left: cfg.worldPadding,
    top: cfg.worldPadding,
    right: Math.max(cfg.worldPadding + 100, width - cfg.worldPadding),
    bottom: Math.max(cfg.worldPadding + 100, height - cfg.worldPadding),
  }

  const pos = new Map<string, Point>()
  const owner = new Map<string, string>()
  const allEdges = constellations.flatMap((c) => c.edges)

  for (const c of constellations) {
    for (const id of c.taskIds) {
      const f = fixed[id]
      if (f) {
        pos.set(id, {
          x: Math.min(bounds.right, Math.max(bounds.left, f.x)),
          y: Math.min(bounds.bottom, Math.max(bounds.top, f.y)),
        })
        owner.set(id, c.id)
      }
    }
  }

  const constellationBoxes = new Map<string, Bounds>()
  const recomputeBoxes = () => {
    constellationBoxes.clear()
    for (const c of constellations) {
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const id of c.taskIds) {
        const p = pos.get(id)
        if (!p) continue
        minX = Math.min(minX, p.x)
        minY = Math.min(minY, p.y)
        maxX = Math.max(maxX, p.x)
        maxY = Math.max(maxY, p.y)
      }
      if (Number.isFinite(minX)) {
        constellationBoxes.set(c.id, { left: minX, top: minY, right: maxX, bottom: maxY })
      }
    }
  }
  recomputeBoxes()

  const crosses = (parentId: string, childId: string, p: Point): boolean => {
    const a = pos.get(parentId)!
    for (const e of allEdges) {
      if (e.from === parentId || e.to === parentId || e.from === childId || e.to === childId) continue
      const s = pos.get(e.from)
      const t = pos.get(e.to)
      if (s && t && segmentsCross(a, p, s, t)) return true
    }
    return false
  }

  const pickRoot = (c: Constellation, rng: Rng): Point => {
    const candidates: Point[] = []
    if (hint) {
      for (let i = 0; i < Math.floor(cfg.rootCandidates / 2); i++) {
        const ang = rng() * Math.PI * 2
        const r = rng() * cfg.hintRadius
        candidates.push({
          x: Math.min(bounds.right, Math.max(bounds.left, hint.x + Math.cos(ang) * r)),
          y: Math.min(bounds.bottom, Math.max(bounds.top, hint.y + Math.sin(ang) * r)),
        })
      }
    }
    for (let i = 0; i < cfg.rootCandidates; i++) {
      candidates.push({
        x: range(rng, bounds.left, bounds.right),
        y: range(rng, bounds.top, bounds.bottom),
      })
    }

    let best = candidates[0] ?? { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 }
    let bestScore = -Infinity
    for (const p of candidates) {
      let minStarD = Infinity
      for (const q of pos.values()) minStarD = Math.min(minStarD, dist(p, q))

      let minBoxD = Infinity
      for (const [oid, box] of constellationBoxes) {
        if (oid === c.id) continue
        const dBox = boxGapBetween(
          { left: p.x - 40, top: p.y - 40, right: p.x + 40, bottom: p.y + 40 },
          box,
        )
        if (dBox >= 0) minBoxD = Math.min(minBoxD, dBox)
      }

      const hintPenalty = hint ? Math.max(0, dist(p, hint) - cfg.hintRadius) * 0.25 : 0
      const score = Math.min(minStarD, minBoxD * 1.4) - hintPenalty
      if (score > bestScore) {
        bestScore = score
        best = p
      }
    }
    return best
  }

  const pickChild = (parentId: string, childId: string, cid: string, rng: Rng): Point => {
    const parent = pos.get(parentId)!
    const cands: { p: Point; own: number; other: number; segDist: number; crosses: boolean }[] = []

    for (let i = 0; i < cfg.candidatesPerStar; i++) {
      const angle = rng() * Math.PI * 2
      const d = range(rng, linkMin, linkMax)
      const p = {
        x: Math.min(bounds.right, Math.max(bounds.left, parent.x + Math.cos(angle) * d)),
        y: Math.min(bounds.bottom, Math.max(bounds.top, parent.y + Math.sin(angle) * d)),
      }
      let own = Infinity
      let other = Infinity
      for (const [id, q] of pos) {
        if (id === childId) continue
        const dd = dist(p, q)
        if (owner.get(id) === cid) own = Math.min(own, dd)
        else other = Math.min(other, dd)
      }

      let segDist = Infinity
      for (const e of allEdges) {
        if (owner.get(e.from) === cid || owner.get(e.to) === cid) continue
        const a = pos.get(e.from)
        const b = pos.get(e.to)
        if (a && b) segDist = Math.min(segDist, pointToSegmentDist(p, a, b))
      }

      cands.push({ p, own, other, segDist, crosses: crosses(parentId, childId, p) })
    }

    for (const relax of [1, 0.8, 0.6]) {
      let best: Point | null = null
      let bestScore = -Infinity
      for (const c of cands) {
        if (c.own < minStar * relax || c.other < gap * relax || c.segDist < segMinDist * relax) {
          continue
        }
        if (c.crosses && relax > 0.6) continue
        const score =
          Math.min(c.other, gap * 3) +
          Math.min(c.own, minStar * 3) * 0.5 +
          rng() * linkMax * 0.8
        if (score > bestScore) {
          bestScore = score
          best = c.p
        }
      }
      if (best) return best
    }

    return cands[0]?.p ?? parent
  }

  const ordered = [...constellations].sort(
    (a, b) => b.taskIds.length - a.taskIds.length || (a.id < b.id ? -1 : 1),
  )

  for (const c of ordered) {
    const rng = createRng(c.id)
    const adjacency = new Map<string, string[]>()
    for (const id of c.taskIds) adjacency.set(id, [])
    for (const e of c.edges) {
      adjacency.get(e.from)?.push(e.to)
      adjacency.get(e.to)?.push(e.from)
    }

    const queue = c.taskIds.filter((id) => pos.has(id))
    if (queue.length === 0) {
      const root = c.taskIds[0]
      pos.set(root, pickRoot(c, rng))
      owner.set(root, c.id)
      queue.push(root)
    }

    const seen = new Set(queue)
    while (queue.length > 0) {
      const u = queue.shift()!
      for (const v of [...(adjacency.get(u) ?? [])].sort()) {
        if (seen.has(v)) continue
        seen.add(v)
        if (!pos.has(v)) {
          pos.set(v, pickChild(u, v, c.id, rng))
          owner.set(v, c.id)
        }
        queue.push(v)
      }
    }
    recomputeBoxes()
  }

  const out: Record<string, Point> = {}
  for (const [id, p] of pos) out[id] = { x: p.x, y: p.y }
  return out
}