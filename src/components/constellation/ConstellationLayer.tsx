'use client'

import { useCallback, useId, useMemo, useState } from 'react'
import { useElementSize } from '@/hooks/useElementSize'
import { useSkyLayout } from '@/hooks/useSkyLayout'
import { getAppearance } from '@/lib/constellation/appearance'
import { APPEAR, STAR } from '@/lib/constellation/config'
import { buildConstellations } from '@/lib/constellation/graph'
import type { Point, SkyLink, SkyTask } from '@/lib/constellation/types'
import { formatDueLabel } from '@/lib/domain/dates'
import { StarDefs, makeSkyIds } from './StarDefs'
import { StarNode } from './StarNode'
import { StarTooltip } from './StarTooltip'
import styles from './constellation.module.css'

interface Props {
  tasks: SkyTask[]
  links: SkyLink[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** "Agora" vindo do pai (mantém a renderização pura e testável). */
  now: number
}

/** Recua os dois extremos para a linha não encostar nas estrelas. */
function shorten(a: Point, b: Point, inset: number): [Point, Point] | null {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy)
  if (len <= inset * 2 + 4) return null
  const ux = dx / len
  const uy = dy / len
  return [
    { x: a.x + ux * inset, y: a.y + uy * inset },
    { x: b.x - ux * inset, y: b.y - uy * inset },
  ]
}

/**
 * Camada SVG com as constelações: linhas entre tasks ligadas + uma estrela por task.
 * Ocupa o pai inteiro (absolute inset-0); só os nós recebem ponteiro.
 */
export function ConstellationLayer({ tasks, links, selectedId, onSelect, now }: Props) {
  const [ref, { width, height }] = useElementSize<HTMLDivElement>()
  const ids = makeSkyIds(useId())
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const constellations = useMemo(() => buildConstellations(tasks, links), [tasks, links])
  const positions = useSkyLayout(constellations, width, height)
  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks])

  // por task: a que constelação pertence e quando "nasce" na animação de formação
  const meta = useMemo(() => {
    const m = new Map<string, { cid: string; delay: number }>()
    constellations.forEach((c, ci) =>
      c.taskIds.forEach((id, i) =>
        m.set(id, {
          cid: c.id,
          delay: APPEAR.baseMs + ci * APPEAR.constellationStaggerMs + i * APPEAR.nodeStaggerMs,
        }),
      ),
    )
    return m
  }, [constellations])

  const activeId = hoveredId ?? selectedId
  const activeCid = activeId ? (meta.get(activeId)?.cid ?? null) : null

  const handleSelect = useCallback(
    (id: string) => onSelect(id === selectedId ? null : id),
    [onSelect, selectedId],
  )

  const ready = width > 0 && height > 0
  const px = (id: string): Point | null => {
    const p = positions[id]
    return p ? { x: p.x * width, y: p.y * height } : null
  }

  const hovered = hoveredId ? taskById.get(hoveredId) : undefined
  const hoveredPoint = hoveredId ? px(hoveredId) : null

  return (
    <div ref={ref} className={styles.layer}>
      {ready && (
        <svg
          className={styles.svg}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="group"
          aria-label="Constelações de tarefas"
        >
          <StarDefs ids={ids} />

          <g>
            {constellations.flatMap((c) =>
              c.edges.map((e) => {
                const a = px(e.from)
                const b = px(e.to)
                if (!a || !b) return null
                const seg = shorten(a, b, STAR.linkInset)
                if (!seg) return null
                const lit = taskById.get(e.from)?.status === 'DONE' && taskById.get(e.to)?.status === 'DONE'
                const delay = Math.max(
                  0,
                  Math.max(meta.get(e.from)?.delay ?? 0, meta.get(e.to)?.delay ?? 0) - 260,
                )
                return (
                  <path
                    key={`${e.from}-${e.to}`}
                    d={`M${seg[0].x.toFixed(1)} ${seg[0].y.toFixed(1)}L${seg[1].x.toFixed(1)} ${seg[1].y.toFixed(1)}`}
                    pathLength={1}
                    className={styles.line}
                    data-lit={lit}
                    data-dimmed={activeCid !== null && activeCid !== c.id}
                    style={{ animationDelay: `${Math.round(delay)}ms` }}
                  />
                )
              }),
            )}
          </g>

          <g>
            {constellations.flatMap((c) => c.taskIds).map((id) => {
              const task = taskById.get(id)
              const p = px(id)
              if (!task || !p) return null
              const ap = getAppearance(task, now)
              const m = meta.get(id)!
              return (
                <StarNode
                  key={id}
                  id={id}
                  x={p.x}
                  y={p.y}
                  done={ap.done}
                  overdue={ap.overdue}
                  spikeRadius={ap.spikeRadius}
                  glowRadius={ap.glowRadius}
                  glowOpacity={ap.glowOpacity}
                  appearDelay={m.delay}
                  selected={selectedId === id}
                  dimmed={activeCid !== null && activeCid !== m.cid}
                  ariaLabel={`${task.title}. ${formatDueLabel(task.dueAt, now, ap.done)}`}
                  ids={ids}
                  onSelect={handleSelect}
                  onHover={setHoveredId}
                />
              )
            })}
          </g>
        </svg>
      )}

      {hovered && hoveredPoint && (
        <StarTooltip
          title={hovered.title}
          subtitle={[hovered.areaName, formatDueLabel(hovered.dueAt, now, hovered.status === 'DONE')]
            .filter(Boolean)
            .join(' · ')}
          x={hoveredPoint.x}
          y={hoveredPoint.y}
          containerWidth={width}
        />
      )}
    </div>
  )
}
