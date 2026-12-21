'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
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
  /** Mostra os nomes das tasks diretamente na constelação. */
  showLabels: boolean
  /** Alvo de foco vindo do menu lateral (ex.: ao clicar numa categoria ou task). */
  focusTarget: { id: string; nonce: number } | null
  now: number
}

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

export function ConstellationLayer({
  tasks,
  links,
  selectedId,
  onSelect,
  showLabels,
  focusTarget,
  now,
}: Props) {
  const [ref, { width, height }] = useElementSize<HTMLDivElement>()
  const ids = makeSkyIds(useId())
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const constellations = useMemo(() => buildConstellations(tasks, links), [tasks, links])

  // Mundo virtual cresce conforme a quantidade de constelações
  const scaleFactor = useMemo(
    () => Math.max(1.2, Math.sqrt(Math.max(1, constellations.length) / 5)),
    [constellations.length],
  )
  const worldW = Math.round(Math.max(width, 1280) * scaleFactor)
  const worldH = Math.round(Math.max(height, 800) * scaleFactor)

  const positions = useSkyLayout(constellations, worldW, worldH)
  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks])

  // Estado de pan (deslocamento da câmera)
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 })
  const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number; moved: boolean } | null>(null)

  const clampPan = useCallback(
    (x: number, y: number): Point => {
      const minX = Math.min(0, width - worldW)
      const minY = Math.min(0, height - worldH)
      return {
        x: Math.max(minX, Math.min(0, x)),
        y: Math.max(minY, Math.min(0, y)),
      }
    },
    [width, height, worldW, worldH],
  )

  // Centraliza o mundo ao carregar
  useEffect(() => {
    if (width > 0 && height > 0) {
      setPan(clampPan((width - worldW) / 2, (height - worldH) / 2))
    }
  }, [width, height, worldW, worldH, clampPan])

  const px = useCallback(
    (id: string): Point | null => {
      const p = positions[id]
      return p ? { x: p.x * worldW, y: p.y * worldH } : null
    },
    [positions, worldW, worldH],
  )

  // Foca suavemente numa task quando selecionada pelo menu lateral
  useEffect(() => {
    if (!focusTarget || width === 0 || height === 0) return
    const p = px(focusTarget.id)
    if (!p) return
    setPan(clampPan(width / 2 - p.x, height / 2 - p.y))
  }, [focusTarget, px, width, height, clampPan])

  // Metadados de constelação por task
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

  // Navegação por setas dentro da constelação selecionada
  useEffect(() => {
    if (!selectedId) return
    const cid = meta.get(selectedId)?.cid
    if (!cid) return
    const constellation = constellations.find((c) => c.id === cid)
    if (!constellation || constellation.taskIds.length <= 1) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      e.preventDefault()
      const idx = constellation.taskIds.indexOf(selectedId)
      if (idx === -1) return
      const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
      const nextIdx = (idx + delta + constellation.taskIds.length) % constellation.taskIds.length
      const nextId = constellation.taskIds[nextIdx]
      onSelect(nextId)
      const p = px(nextId)
      if (p) setPan(clampPan(width / 2 - p.x, height / 2 - p.y))
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId, meta, constellations, onSelect, px, width, height, clampPan])

  const handleSelect = useCallback(
    (id: string) => onSelect(id === selectedId ? null : id),
    [onSelect, selectedId],
  )

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest(`.${styles.node}`)) return
    dragRef.current = { startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true
    setPan(clampPan(d.panX + dx, d.panY + dy))
  }

  const onPointerUp = () => {
    const d = dragRef.current
    dragRef.current = null
    if (d && !d.moved) onSelect(null)
  }

  const ready = width > 0 && height > 0
  const hovered = hoveredId ? taskById.get(hoveredId) : undefined
  const hoveredPoint = hoveredId ? px(hoveredId) : null

  return (
    <div
      ref={ref}
      className={styles.layer}
      style={{ pointerEvents: 'auto', cursor: dragRef.current ? 'grabbing' : 'grab', touchAction: 'none' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {ready && (
        <svg
          className={styles.svg}
          width={worldW}
          height={worldH}
          viewBox={`0 0 ${worldW} ${worldH}`}
          role="group"
          aria-label="Constelações de tarefas"
          style={{
            transform: `translate3d(${pan.x.toFixed(1)}px, ${pan.y.toFixed(1)}px, 0)`,
            transition: dragRef.current ? 'none' : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <StarDefs ids={ids} />

          {/* Nomes das categorias atrás das constelações */}
          <g aria-hidden>
            {constellations.map((c) => {
              const pts = c.taskIds.map(px).filter((p): p is Point => p !== null)
              if (pts.length === 0) return null
              const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length
              const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length
              const category = taskById.get(c.taskIds[0])?.areaName
              if (!category) return null
              return (
                <text
                  key={`cat-${c.id}`}
                  x={cx}
                  y={cy}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={styles.categoryLabel}
                  data-active={activeCid === c.id}
                  data-dimmed={activeCid !== null && activeCid !== c.id}
                >
                  {category}
                </text>
              )
            })}
          </g>

          {/* Ligações */}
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

          {/* Estrelas */}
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
                  title={task.title}
                  showLabel={showLabels}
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
          x={hoveredPoint.x + pan.x}
          y={hoveredPoint.y + pan.y}
          containerWidth={width}
        />
      )}
    </div>
  )
}