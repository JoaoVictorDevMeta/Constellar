import { SKY_LAYOUT, type LayoutConfig } from './config'
import { createRng, range, type Rng } from './random'
import type { Constellation, Point } from './types'

interface Size {
  width: number
  height: number
}
interface Bounds {
  left: number
  top: number
  right: number
  bottom: number
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

const ccw = (a: Point, b: Point, c: Point) => (c.y - a.y) * (b.x - a.x) - (b.y - a.y) * (c.x - a.x)

/** Cruzamento próprio (as pontas encostando não contam). */
function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  return ccw(a, c, d) * ccw(b, c, d) < 0 && ccw(a, b, c) * ccw(a, b, d) < 0
}

const clampTo = (b: Bounds, p: Point): Point => ({
  x: Math.min(b.right, Math.max(b.left, p.x)),
  y: Math.min(b.bottom, Math.max(b.top, p.y)),
})

export function responsiveScale(size: Size, cfg: LayoutConfig = SKY_LAYOUT): number {
  const s = Math.min(size.width, size.height) / cfg.referenceSize
  return Math.min(cfg.maxScale, Math.max(cfg.minScale, s))
}

/**
 * Decide onde cada estrela fica.
 *
 * - Cada constelação sorteia um centro afastado das demais (best-candidate: de N sorteios, o mais
 *   longe de tudo) e cresce como uma árvore: cada estrela nasce perto de uma vizinha já posicionada.
 * - Regras (relaxadas aos poucos se o céu estiver cheio): distância mínima entre estrelas,
 *   distância maior entre constelações diferentes, e ligações que não se cruzam.
 * - Determinístico (PRNG com seed). `fixed` mantém posições já decididas: só o que é novo é sorteado.
 *
 * Entrada e saída em coordenadas NORMALIZADAS (0..1), independentes do tamanho da tela.
 */
export function layoutConstellations(
  constellations: readonly Constellation[],
  size: Size,
  fixed: Readonly<Record<string, Point>> = {},
  overrides: Partial<LayoutConfig> = {},
): Record<string, Point> {
  const cfg: LayoutConfig = { ...SKY_LAYOUT, ...overrides }
  const { width, height } = size
  if (width <= 0 || height <= 0) return {}

  const k = responsiveScale(size, cfg)
  const minStar = cfg.minStarDistance * k
  const gap = cfg.constellationGap * k
  const linkMin = cfg.linkDistance.min * k
  const linkMax = cfg.linkDistance.max * k

  const padX = (p: number) => Math.min(p, width * 0.22)
  const padY = (p: number) => Math.min(p, height * 0.22)
  const bounds: Bounds = {
    left: padX(cfg.padding.left),
    top: padY(cfg.padding.top),
    right: width - padX(cfg.padding.right),
    bottom: height - padY(cfg.padding.bottom),
  }

  const pos = new Map<string, Point>()
  const owner = new Map<string, string>()
  const allEdges = constellations.flatMap((c) => c.edges)

  for (const c of constellations) {
    for (const id of c.taskIds) {
      const f = fixed[id]
      if (f) {
        pos.set(id, { x: f.x * width, y: f.y * height })
        owner.set(id, c.id)
      }
    }
  }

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
    const reach = Math.min(linkMax * Math.min(c.taskIds.length - 1, 3) * 0.6, Math.min(width, height) * 0.2)
    let inner: Bounds = {
      left: bounds.left + reach,
      top: bounds.top + reach,
      right: bounds.right - reach,
      bottom: bounds.bottom - reach,
    }
    if (inner.right <= inner.left || inner.bottom <= inner.top) inner = bounds

    let best: Point = { x: (inner.left + inner.right) / 2, y: (inner.top + inner.bottom) / 2 }
    let bestScore = -1
    for (let i = 0; i < cfg.rootCandidates; i++) {
      const p = { x: range(rng, inner.left, inner.right), y: range(rng, inner.top, inner.bottom) }
      let score = Infinity
      for (const q of pos.values()) score = Math.min(score, dist(p, q))
      if (score > bestScore) {
        best = p
        bestScore = score
      }
    }
    return best
  }

  const pickChild = (parentId: string, childId: string, cid: string, rng: Rng): Point => {
    const parent = pos.get(parentId)!
    const cands: { p: Point; own: number; other: number; crosses: boolean }[] = []

    for (let i = 0; i < cfg.candidatesPerStar; i++) {
      const angle = rng() * Math.PI * 2
      const d = range(rng, linkMin, linkMax)
      const p = clampTo(bounds, { x: parent.x + Math.cos(angle) * d, y: parent.y + Math.sin(angle) * d })
      let own = Infinity
      let other = Infinity
      for (const [id, q] of pos) {
        if (id === childId) continue
        const dd = dist(p, q)
        if (owner.get(id) === cid) own = Math.min(own, dd)
        else other = Math.min(other, dd)
      }
      cands.push({ p, own, other, crosses: crosses(parentId, childId, p) })
    }

    for (const relax of [1, 0.8, 0.6]) {
      let best: Point | null = null
      let bestScore = -Infinity
      for (const c of cands) {
        if (c.own < minStar * relax || c.other < gap * relax) continue
        if (c.crosses && relax > 0.6) continue
        // prefere espaço livre, com um pouco de acaso para o desenho ficar orgânico
        const score =
          Math.min(c.other, gap * 3) + Math.min(c.own, minStar * 3) * 0.5 + rng() * linkMax * 0.8
        if (score > bestScore) {
          best = c.p
          bestScore = score
        }
      }
      if (best) return best
    }

    // céu lotado: fica com o "menos pior"
    let fallback = cands[0].p
    let fallbackScore = -Infinity
    for (const c of cands) {
      const score = Math.min(c.own / minStar, c.other / gap)
      if (score > fallbackScore) {
        fallback = c.p
        fallbackScore = score
      }
    }
    return fallback
  }

  // constelações maiores primeiro (precisam de mais espaço); desempate por id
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
  }

  const out: Record<string, Point> = {}
  for (const [id, p] of pos) out[id] = { x: p.x / width, y: p.y / height }
  return out
}
