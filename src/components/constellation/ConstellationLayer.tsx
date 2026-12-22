'use client'

import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Maximize2, Minus, Plus } from 'lucide-react'
import { useCamera, NO_INSETS, type Insets } from '@/hooks/useCamera'
import { useElementSize } from '@/hooks/useElementSize'
import { useSkyLayout } from '@/hooks/useSkyLayout'
import { getAppearance } from '@/lib/constellation/appearance'
import { minZoomFor } from '@/lib/constellation/camera'
import { APPEAR, CAMERA, STAR } from '@/lib/constellation/config'
import { buildConstellations } from '@/lib/constellation/graph'
import { dominantCategory } from '@/lib/constellation/sectorLayout'
import type { Bounds, Constellation, Point, SelectionState, SkyLink, SkyTask } from '@/lib/constellation/types'
import { formatDueLabel } from '@/lib/domain/dates'
import { DebugOverlay } from './DebugOverlay'
import { SectorGridLayer } from './SectorGridLayer'
import { SectorHud } from './SectorHud'
import { SkyMinimap } from './SkyMinimap'
import { StarDefs, makeSkyIds } from './StarDefs'
import { StarNode } from './StarNode'
import { StarTooltip } from './StarTooltip'
import styles from './constellation.module.css'

export interface ConstellationLayerHandle {
  focusTask: (taskId: string, opts?: { zoom?: number; instant?: boolean }) => void
  focusConstellation: (constellationId: string, opts?: { instant?: boolean }) => void
  focusCategory: (category: string, opts?: { instant?: boolean }) => void
  fitAll: (instant?: boolean) => void
  zoomBy: (factor: number) => void
  panBy: (dx: number, dy: number) => void
}

interface Props {
  tasks: SkyTask[]
  links: SkyLink[]
  selection: SelectionState
  onSelectionChange: (next: SelectionState) => void
  onBackgroundClick?: () => void
  showLabels: boolean
  showSectorGrid: boolean
  showMinimap: boolean
  warpEnabled: boolean
  onSpeedChange?: (speed: number) => void
  insets?: Insets
  now: number
  layoutRevision: number
  debug?: boolean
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

const ConstellationEdges = memo(function ConstellationEdges({
  constellations,
  positions,
  taskById,
  activeCid,
}: {
  constellations: Constellation[]
  positions: Record<string, Point>
  taskById: Map<string, SkyTask>
  activeCid: string | null
}) {
  return (
    <g>
      {constellations.flatMap((c) =>
        c.edges.map((e) => {
          const a = positions[e.from]
          const b = positions[e.to]
          if (!a || !b) return null
          const seg = shorten(a, b, STAR.linkInset)
          if (!seg) return null
          const lit =
            taskById.get(e.from)?.status === 'DONE' &&
            taskById.get(e.to)?.status === 'DONE'
          return (
            <path
              key={`${e.from}-${e.to}`}
              pathLength={1}
              d={`M${seg[0].x.toFixed(1)} ${seg[0].y.toFixed(1)}L${seg[1].x.toFixed(1)} ${seg[1].y.toFixed(1)}`}
              className={styles.line}
              data-lit={lit}
              data-dimmed={activeCid !== null && activeCid !== c.id}
            />
          )
        }),
      )}
    </g>
  )
})

export const ConstellationLayer = forwardRef<ConstellationLayerHandle, Props>(function ConstellationLayer(
  {
    tasks,
    links,
    selection,
    onSelectionChange,
    onBackgroundClick,
    showLabels,
    showSectorGrid,
    showMinimap,
    warpEnabled,
    onSpeedChange,
    insets = NO_INSETS,
    now,
    layoutRevision,
    debug = false,
  },
  ref,
) {
  const rootRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const svgWorldRef = useRef<SVGGElement>(null)
  const [, viewport] = useElementSize<HTMLDivElement>(rootRef)
  const sizeRef = useRef(viewport)
  useEffect(() => {
    sizeRef.current = viewport
  }, [viewport])

  const rawId = useId()
  const ids = useMemo(() => makeSkyIds(rawId), [rawId])

  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [flightLabel, setFlightLabel] = useState<string | null>(null)
  const [zoomPct, setZoomPct] = useState(10)
  const [cameraRevision, setCameraRevision] = useState(0)

  const constellations = useMemo(() => buildConstellations(tasks, links), [tasks, links])
  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks])

  const { positions, world } = useSkyLayout(constellations, layoutRevision)

  const pendingFocusRef = useRef<
    | { kind: 'task'; id: string; zoom?: number; instant?: boolean }
    | { kind: 'constellation'; id: string; instant?: boolean }
    | { kind: 'category'; name: string; instant?: boolean }
    | null
  >(null)
  const pendingStarEnsureRef = useRef<string | null>(null)

  const constellationBoxes = useMemo(() => {
    const out = new Map<string, Bounds & { center: Point; category: string }>()
    for (const c of constellations) {
      let left = Infinity
      let top = Infinity
      let right = -Infinity
      let bottom = -Infinity
      for (const id of c.taskIds) {
        const p = positions[id]
        if (!p) continue
        left = Math.min(left, p.x)
        top = Math.min(top, p.y)
        right = Math.max(right, p.x)
        bottom = Math.max(bottom, p.y)
      }
      if (Number.isFinite(left)) {
        out.set(c.id, {
          left: left - 80,
          top: top - 80,
          right: right + 80,
          bottom: bottom + 80,
          center: { x: (left + right) / 2, y: (top + bottom) / 2 },
          category: dominantCategory(c, taskById),
        })
      }
    }
    return out
  }, [constellations, positions, taskById])

  const camera = useCamera({
    rootRef,
    worldRef,
    svgWorldRef,
    world,
    viewport,
    insets,
    onSpeedChange,
    onFlightStateChange: setFlightLabel,
  })

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setZoomPct(camera.getZoomPercent())
    })
    let lastPct = camera.getZoomPercent()
    const unsubscribe = camera.subscribe(() => {
      const nextPct = camera.getZoomPercent()
      if (nextPct !== lastPct) {
        lastPct = nextPct
        setZoomPct(nextPct)
        setCameraRevision((revision) => (revision + 1) % 100000)
      }
    })
    return () => {
      cancelAnimationFrame(raf)
      unsubscribe()
    }
  }, [camera])

  const introDoneRef = useRef(false)
  useEffect(() => {
    if (viewport.width <= 0 || viewport.height <= 0 || Object.keys(positions).length === 0) return
    if (introDoneRef.current) return
    introDoneRef.current = true
    const boxes = [...constellationBoxes.values()]
    if (boxes.length === 0) {
      camera.fitAll(true)
      return
    }
    const center = {
      x: boxes.reduce((acc, b) => acc + b.center.x, 0) / boxes.length,
      y: boxes.reduce((acc, b) => acc + b.center.y, 0) / boxes.length,
    }
    const minZ = minZoomFor(world, viewport, insets)
    const startZoom = Math.min(CAMERA.frameMaxZoom, Math.max(minZ * 2.2, 0.34))
    camera.flyTo(center, { zoom: startZoom, instant: true })
  }, [viewport, positions, constellationBoxes, world, insets, camera])

  const focusTask = useCallback(
    (taskId: string, opts: { zoom?: number; instant?: boolean } = {}) => {
      const p = positions[taskId]
      const vp = sizeRef.current
      if (!p || vp.width <= 0 || vp.height <= 0) {
        pendingFocusRef.current = { kind: 'task', id: taskId, ...opts }
        return
      }
      const curZoom = camera.getCamera().zoom
      const task = taskById.get(taskId)
      camera.flyTo(p, {
        zoom: opts.zoom ?? Math.max(curZoom, CAMERA.focusZoom),
        instant: opts.instant,
        label: task?.title ?? null,
      })
    },
    [positions, taskById, camera],
  )

  const focusConstellation = useCallback(
    (constellationId: string, opts: { instant?: boolean } = {}) => {
      const box = constellationBoxes.get(constellationId)
      const vp = sizeRef.current
      if (!box || vp.width <= 0 || vp.height <= 0) {
        pendingFocusRef.current = { kind: 'constellation', id: constellationId, ...opts }
        return
      }
      camera.fitBounds(box, {
        padding: CAMERA.framePadding,
        maxZoom: CAMERA.frameMaxZoom,
        instant: opts.instant,
        label: box.category,
      })
    },
    [constellationBoxes, camera],
  )

  const focusCategory = useCallback(
    (category: string, opts: { instant?: boolean } = {}) => {
      const matching = [...constellationBoxes.entries()].filter(([, b]) => b.category === category)
      const vp = sizeRef.current
      if (matching.length === 0 || vp.width <= 0 || vp.height <= 0) {
        pendingFocusRef.current = { kind: 'category', name: category, ...opts }
        return
      }
      const union: Bounds = {
        left: Math.min(...matching.map(([, b]) => b.left)),
        top: Math.min(...matching.map(([, b]) => b.top)),
        right: Math.max(...matching.map(([, b]) => b.right)),
        bottom: Math.max(...matching.map(([, b]) => b.bottom)),
      }
      const availW = Math.max(1, vp.width - insets.left - insets.right - CAMERA.framePadding * 2)
      const availH = Math.max(1, vp.height - insets.top - insets.bottom - CAMERA.framePadding * 2)
      const estZoom = Math.min(
        availW / Math.max(1, union.right - union.left),
        availH / Math.max(1, union.bottom - union.top),
      )
      if (estZoom >= 0.3) {
        camera.fitBounds(union, {
          padding: CAMERA.framePadding,
          maxZoom: CAMERA.frameMaxZoom,
          instant: opts.instant,
          label: category,
        })
      } else {
        const curCenter = camera.getCenter()
        matching.sort(
          ([, a], [, b]) =>
            Math.hypot(a.center.x - curCenter.x, a.center.y - curCenter.y) -
            Math.hypot(b.center.x - curCenter.x, b.center.y - curCenter.y),
        )
        const [, box] = matching[0]
        camera.fitBounds(box, {
          padding: CAMERA.framePadding,
          maxZoom: CAMERA.frameMaxZoom,
          instant: opts.instant,
          label: category,
        })
      }
    },
    [constellationBoxes, insets, camera],
  )

  useEffect(() => {
    const pending = pendingFocusRef.current
    if (!pending || viewport.width <= 0 || viewport.height <= 0 || Object.keys(positions).length === 0) {
      return
    }
    pendingFocusRef.current = null
    if (pending.kind === 'task') focusTask(pending.id, pending)
    else if (pending.kind === 'constellation') focusConstellation(pending.id, pending)
    else focusCategory(pending.name, pending)
  }, [viewport, positions, focusTask, focusConstellation, focusCategory])

  useEffect(() => {
    const ensureId = pendingStarEnsureRef.current
    if (!ensureId || selection.taskId !== ensureId) return
    pendingStarEnsureRef.current = null
    const pt = positions[ensureId]
    if (!pt) return
    const task = taskById.get(ensureId)
    if (camera.getCamera().zoom < 0.6) {
      camera.flyTo(pt, { zoom: 0.9, label: task?.title ?? null })
    } else {
      camera.ensureVisible(pt, CAMERA.ensureMargin)
    }
  }, [selection.taskId, insets, positions, taskById, camera])

  useImperativeHandle(
    ref,
    () => ({
      focusTask,
      focusConstellation,
      focusCategory,
      fitAll: camera.fitAll,
      zoomBy: camera.zoomBy,
      panBy: camera.panBy,
    }),
    [focusTask, focusConstellation, focusCategory, camera],
  )

  const meta = useMemo(() => {
    const m = new Map<string, { cid: string; category: string; delay: number }>()
    constellations.forEach((c, ci) => {
      const cat = dominantCategory(c, taskById)
      c.taskIds.forEach((id, i) =>
        m.set(id, {
          cid: c.id,
          category: cat,
          delay: APPEAR.baseMs + ci * APPEAR.constellationStaggerMs + i * APPEAR.nodeStaggerMs,
        }),
      )
    })
    return m
  }, [constellations, taskById])

  const activeCid = hoveredId ? (meta.get(hoveredId)?.cid ?? null) : selection.constellationId

  const handleSelectStar = useCallback(
    (id: string) => {
      const m = meta.get(id)
      const isSame = selection.taskId === id
      pendingStarEnsureRef.current = isSame ? null : id
      onSelectionChange({
        taskId: isSame ? null : id,
        constellationId: m?.cid ?? null,
        categoryKey: m?.category ?? null,
      })
    },
    [meta, selection.taskId, onSelectionChange],
  )

  const minimapDots = useMemo(
    () =>
      constellations
        .map((c) => {
          const box = constellationBoxes.get(c.id)
          if (!box) return null
          const firstTask = c.taskIds.map((id) => taskById.get(id)).find(Boolean)
          return {
            id: c.id,
            category: firstTask?.areaKind ?? 'PERSONAL',
            x: box.center.x,
            y: box.center.y,
          }
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [constellations, constellationBoxes, taskById],
  )

  const categoryLabels = useMemo(() => {
    void cameraRevision
    const zoom = camera.getCamera().zoom
    const labelScale = Math.min(6, Math.max(0.75, 1 / Math.max(0.1, zoom)))
    return [...constellationBoxes.entries()].map(([cid, box]) => ({
      id: cid,
      category: box.category,
      active: cid === activeCid,
      x: box.center.x,
      y: box.top - 36,
      labelScale,
    }))
  }, [constellationBoxes, activeCid, camera, cameraRevision])

  const handleHoverStar = useCallback((id: string | null) => {
    if (id !== null && rootRef.current?.dataset.dragging === 'true') return
    setHoveredId(id)
  }, [])

  const hovered = hoveredId ? taskById.get(hoveredId) : undefined
  const hoveredPoint = hoveredId ? positions[hoveredId] : undefined

  return (
    <>
      {/* Camada 1A (z-10): mapa interativo de constelações e estrelas */}
      <div className="fixed inset-0 z-10">
        <div
          ref={rootRef}
          className={styles.layer}
          data-warp={warpEnabled}
          onClick={(e) => {
            if (e.target === rootRef.current || e.target === svgRef.current) {
              onBackgroundClick?.()
            }
          }}
        >
          <svg
            ref={svgRef}
            className={styles.svg}
            width={viewport.width || '100%'}
            height={viewport.height || '100%'}
            role="group"
            aria-label="Constelações de tarefas"
          >
            <StarDefs ids={ids} />

            <g ref={svgWorldRef}>
              {showSectorGrid && <SectorGridLayer world={world} />}

              <ConstellationEdges
                constellations={constellations}
                positions={positions}
                taskById={taskById}
                activeCid={activeCid}
              />

              <g>
                {constellations.flatMap((c) =>
                  c.taskIds.map((id) => {
                    const task = taskById.get(id)
                    const p = positions[id]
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
                        selected={selection.taskId === id}
                        dimmed={activeCid !== null && activeCid !== m.cid}
                        ariaLabel={`${task.title}. ${formatDueLabel(task.dueAt, now, ap.done)}`}
                        ids={ids}
                        onSelect={handleSelectStar}
                        onHover={handleHoverStar}
                      />
                    )
                  }),
                )}
              </g>
            </g>
          </svg>

          <div ref={worldRef} className={styles.worldOverlay}>
            {categoryLabels.map((label) => (
              <div
                key={`world-label-${label.id}`}
                className={styles.screenCategoryLabel}
                data-active={label.active}
                style={{
                  left: label.x,
                  top: label.y,
                  transform: `translate(-50%, -100%) scale(${label.labelScale.toFixed(3)})`,
                }}
              >
                {label.category}
              </div>
            ))}

            {hovered && hoveredPoint && (
              <StarTooltip
                title={hovered.title}
                subtitle={[hovered.areaName, formatDueLabel(hovered.dueAt, now, hovered.status === 'DONE')]
                  .filter(Boolean)
                  .join(' · ')}
                x={hoveredPoint.x}
                y={hoveredPoint.y}
              />
            )}
          </div>
        </div>
      </div>

      {/* Camada 1B (z-20): métodos e controles de navegação do mapa (isolados do drag/wheel do mapa) */}
      <div className="pointer-events-none fixed inset-0 z-20">
        <SectorHud
          viewport={viewport}
          insets={insets}
          cameraRef={camera.cameraRef}
          subscribeCamera={camera.subscribe}
          flightLabel={flightLabel}
        />

        {showMinimap && (
          <SkyMinimap
            world={world}
            viewport={viewport}
            hasRightPanel={insets.right > 300}
            dots={minimapDots}
            selectedConstellationId={selection.constellationId}
            cameraRef={camera.cameraRef}
            subscribeCamera={camera.subscribe}
            onFlyTo={(pt) =>
              camera.flyTo(pt, {
                zoom: Math.max(camera.getCamera().zoom, CAMERA.focusZoom),
              })
            }
          />
        )}

        <div
          data-camera-ignore
          className="glass pointer-events-auto fixed bottom-5 right-5 z-20 flex w-fit items-center gap-1.5 rounded-full px-2 py-1.5 text-sm"
        >
          <button
            type="button"
            onClick={() => camera.zoomBy(1 / CAMERA.zoomStep)}
            aria-label="Diminuir zoom"
            className="rounded-full p-2 text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            <Minus className="size-4" />
          </button>
          <span className="min-w-[52px] text-center text-xs font-medium tabular-nums text-sky-100">
            {zoomPct}%
          </span>
          <button
            type="button"
            onClick={() => camera.zoomBy(CAMERA.zoomStep)}
            aria-label="Aumentar zoom"
            className="rounded-full p-2 text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            <Plus className="size-4" />
          </button>
          <div className="mx-0.5 h-4 w-px bg-white/15" />
          <button
            type="button"
            onClick={() => camera.fitAll(false)}
            title="Visão geral do céu (0)"
            aria-label="Visão geral do céu"
            className="rounded-full p-2 text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            <Maximize2 className="size-4" />
          </button>
        </div>

        {debug && (
          <DebugOverlay
            camera={camera.getCamera()}
            viewport={viewport}
            insets={insets}
            selectedConstellationId={selection.constellationId}
            boxes={[...constellationBoxes.entries()].map(([id, b]) => ({ id, bounds: b }))}
          />
        )}
      </div>
    </>
  )
})
