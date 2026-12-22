'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { MotionConfig } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import {
  ConstellationLayer,
  type ConstellationLayerHandle,
} from '@/components/constellation/ConstellationLayer'
import { SkyScene } from '@/components/constellation/SkyScene'
import { useElementSize } from '@/hooks/useElementSize'
import { CAMERA } from '@/lib/constellation/config'
import { buildConstellations } from '@/lib/constellation/graph'
import { positionStore } from '@/lib/constellation/positionStore'
import { preferencesStore } from '@/lib/constellation/preferencesStore'
import { dominantCategory } from '@/lib/constellation/sectorLayout'
import type { SelectionState, SkyLink, SkyTask } from '@/lib/constellation/types'
import { sanitizeTasks } from '@/lib/tasks/sanitize'
import { AppearancePanel } from './AppearancePanel'
import { CreateTaskModal } from './CreateTaskModal'
import { SkyHeader } from './SkyHeader'
import { SkyLegend } from './SkyLegend'
import { SkySidebar } from './SkySidebar'
import { TaskDetailPanel } from './TaskDetailPanel'

interface Props {
  initialTasks: SkyTask[]
  links: SkyLink[]
  now: number
}

type FocusTarget =
  | { kind: 'task'; id: string }
  | { kind: 'constellation'; id: string }
  | { kind: 'category'; name: string }

type FocusRequest = FocusTarget & { seq: number }

export function TasksScene({ initialTasks, links: initialLinks, now }: Props) {
  const [mainRef, mainSize] = useElementSize<HTMLElement>()
  const layerRef = useRef<ConstellationLayerHandle>(null)
  const appearanceBtnRef = useRef<HTMLButtonElement>(null)
  const speedRef = useRef(0)

  const [tasks, setTasks] = useState(() => sanitizeTasks(initialTasks))
  const [links, setLinks] = useState(initialLinks)
  const [selection, setSelection] = useState<SelectionState>({
    categoryKey: null,
    constellationId: null,
    taskId: null,
  })
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null)
  const [layoutRevision, setLayoutRevision] = useState(0)
  const [createOpen, setCreateOpen] = useState<{ open: boolean; area?: string }>({ open: false })
  const [appearanceOpen, setAppearanceOpen] = useState(false)
  const [isDebug] = useState(() =>
    process.env.NODE_ENV === 'development' &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug') === '1',
  )

  const prefs = useSyncExternalStore(
    preferencesStore.subscribe,
    preferencesStore.getSnapshot,
    preferencesStore.getSnapshot,
  )

  const visible = useMemo(() => tasks.filter((t) => t.status !== 'CANCELED'), [tasks])
  const taskById = useMemo(() => new Map(visible.map((t) => [t.id, t])), [visible])
  const constellations = useMemo(() => buildConstellations(visible, links), [visible, links])

  const orderedConstellations = useMemo(() => {
    return [...constellations].sort((a, b) => {
      const catA = dominantCategory(a, taskById)
      const catB = dominantCategory(b, taskById)
      const cmp = catA.localeCompare(catB, 'pt-BR')
      return cmp !== 0 ? cmp : a.id.localeCompare(b.id)
    })
  }, [constellations, taskById])

  const selected = selection.taskId ? (taskById.get(selection.taskId) ?? null) : null

  const stats = useMemo(() => {
    const done = visible.filter((t) => t.status === 'DONE').length
    return {
      done,
      pending: visible.length - done,
      constellations: constellations.length,
    }
  }, [visible, constellations.length])

  const insets = useMemo(() => {
    const w = mainSize.width
    const rawLeft = sidebarOpen ? 344 : 24
    const rawRight = selected ? 392 : 24
    if (w <= 0) {
      return { left: rawLeft, right: rawRight, top: 96, bottom: 72 }
    }
    const maxTotal = Math.max(0, w - 260)
    const sum = rawLeft + rawRight
    const scale = sum > maxTotal && sum > 0 ? maxTotal / sum : 1
    return {
      left: Math.round(rawLeft * scale),
      right: Math.round(rawRight * scale),
      top: 96,
      bottom: 72,
    }
  }, [mainSize.width, sidebarOpen, selected])

  const activeIdx = selection.constellationId
    ? orderedConstellations.findIndex((c) => c.id === selection.constellationId)
    : -1

  const positionLabel =
    orderedConstellations.length > 0
      ? `${Math.max(1, activeIdx + 1)}/${orderedConstellations.length}`
      : null

  const queueFocus = useCallback((req: FocusTarget) => {
    setFocusRequest((prev) => ({ ...req, seq: (prev?.seq ?? 0) + 1 }))
  }, [])

  useEffect(() => {
    if (!focusRequest) return
    if (focusRequest.kind === 'task') {
      layerRef.current?.focusTask(focusRequest.id)
    } else if (focusRequest.kind === 'constellation') {
      layerRef.current?.focusConstellation(focusRequest.id)
    } else {
      layerRef.current?.focusCategory(focusRequest.name)
    }
  }, [focusRequest])

  const stepConstellation = useCallback(
    (delta: number) => {
      if (orderedConstellations.length === 0) return
      const nextIdx =
        activeIdx === -1
          ? 0
          : (activeIdx + delta + orderedConstellations.length) % orderedConstellations.length
      const target = orderedConstellations[nextIdx]
      setSelection({
        categoryKey: dominantCategory(target, taskById),
        constellationId: target.id,
        taskId: target.taskIds[0] ?? null,
      })
      queueFocus({ kind: 'constellation', id: target.id })
    },
    [orderedConstellations, activeIdx, taskById, queueFocus],
  )

  const handleSelectCategory = useCallback(
    (category: string | null) => {
      if (!category) {
        setSelection((prev) => ({ ...prev, categoryKey: null }))
        return
      }
      const first = orderedConstellations.find((c) => dominantCategory(c, taskById) === category)
      setSelection({
        categoryKey: category,
        constellationId: first?.id ?? null,
        taskId: null,
      })
      queueFocus({ kind: 'category', name: category })
    },
    [orderedConstellations, taskById, queueFocus],
  )

  const handleSelectFromSidebar = useCallback(
    (id: string) => {
      const owner = constellations.find((c) => c.taskIds.includes(id))
      setSelection({
        categoryKey: owner ? dominantCategory(owner, taskById) : null,
        constellationId: owner?.id ?? null,
        taskId: id,
      })
      queueFocus({ kind: 'task', id })
    },
    [constellations, taskById, queueFocus],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.key === '[') stepConstellation(-1)
      else if (e.key === ']') stepConstellation(1)
      else if (e.key === '0') layerRef.current?.fitAll(false)
      else if (e.key === '+' || e.key === '=') layerRef.current?.zoomBy(CAMERA.zoomStep)
      else if (e.key === '-') layerRef.current?.zoomBy(1 / CAMERA.zoomStep)
      else if (e.key === 'n' || e.key === 'N') setCreateOpen({ open: true })
      else if (e.key === 'Escape') {
        if (createOpen.open) setCreateOpen({ open: false })
        else if (appearanceOpen) setAppearanceOpen(false)
        else if (selection.taskId) setSelection((s) => ({ ...s, taskId: null }))
        else if (selection.constellationId) setSelection((s) => ({ ...s, constellationId: null }))
        else if (selection.categoryKey) setSelection((s) => ({ ...s, categoryKey: null }))
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const step = e.shiftKey ? 240 : 90
        if (e.key === 'ArrowLeft') layerRef.current?.panBy(step, 0)
        if (e.key === 'ArrowRight') layerRef.current?.panBy(-step, 0)
        if (e.key === 'ArrowUp') layerRef.current?.panBy(0, step)
        if (e.key === 'ArrowDown') layerRef.current?.panBy(0, -step)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stepConstellation, appearanceOpen, createOpen.open, selection])

  const toggleDone = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: t.status === 'DONE' ? 'PENDING' : 'DONE' } : t)),
    )
  }, [])

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: (t.subtasks ?? []).map((s) =>
                s.id === subtaskId ? { ...s, done: !s.done } : s,
              ),
            }
          : t,
      ),
    )
  }, [])

  const addSubtask = useCallback((taskId: string, title: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: [...(t.subtasks ?? []), { id: `st-${Date.now().toString(36)}`, title, done: false }] }
          : t,
      ),
    )
  }, [])

  const handleCreateTask = useCallback(
    (task: SkyTask, connectToId: string | null) => {
      setTasks((prev) => [...prev, task])
      if (connectToId) setLinks((prev) => [...prev, { from: connectToId, to: task.id }])
      setSelection({
        categoryKey: task.areaName ?? 'Geral',
        constellationId: null,
        taskId: task.id,
      })
      queueFocus({ kind: 'task', id: task.id })
    },
    [queueFocus],
  )

  const handleRebuildConstellations = useCallback(() => {
    positionStore.clear()
    setSelection({ categoryKey: null, constellationId: null, taskId: null })
    setLayoutRevision((r) => r + 1)
  }, [])

  const handleClearSelection = useCallback(() => {
    setSelection({ categoryKey: null, constellationId: null, taskId: null })
  }, [])

  const handleSpeedChange = useCallback((speed: number) => {
    speedRef.current = speed
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <main ref={mainRef} className="relative h-dvh w-full overflow-hidden">
        {/* Camada 0 (z-0): estrelas de fundo e parallax */}
        <SkyScene speedRef={speedRef} warpEnabled={prefs.warp} />

        {/* Camada 1 (z-10 e z-20): mapa de constelações e métodos de navegação */}
        <ConstellationLayer
          ref={layerRef}
          tasks={visible}
          links={links}
          selection={selection}
          onSelectionChange={setSelection}
          onBackgroundClick={handleClearSelection}
          showLabels={prefs.taskLabels}
          showSectorGrid={prefs.sectorGrid}
          showMinimap={prefs.minimap}
          warpEnabled={prefs.warp}
          onSpeedChange={handleSpeedChange}
          insets={insets}
          now={now}
          layoutRevision={layoutRevision}
          debug={isDebug}
        />

        {/* Camada 2 (z-30+): interface de manejo e modais (acima do mapa e do céu) */}
        <div className="pointer-events-none fixed inset-0 z-30">
          <SkyHeader
            {...stats}
            appearanceOpen={appearanceOpen}
            onToggleAppearance={() => setAppearanceOpen((o) => !o)}
            appearanceButtonRef={appearanceBtnRef}
          />

          <SkySidebar
            tasks={visible}
            selectedId={selection.taskId}
            activeCategory={selection.categoryKey}
            constellationPositionLabel={positionLabel}
            showLabels={prefs.taskLabels}
            open={sidebarOpen}
            onOpenChange={setSidebarOpen}
            onToggleLabels={() => preferencesStore.setPref('taskLabels', !prefs.taskLabels)}
            onSelectTask={handleSelectFromSidebar}
            onOpenCreate={(area) => setCreateOpen({ open: true, area })}
            onSelectCategory={handleSelectCategory}
            onStepConstellation={stepConstellation}
          />

          <SkyLegend />

          <AppearancePanel
            open={appearanceOpen}
            onClose={() => setAppearanceOpen(false)}
            returnFocusRef={appearanceBtnRef}
          />

          {selected && (
            <TaskDetailPanel
              task={selected}
              now={now}
              onToggleDone={toggleDone}
              onToggleSubtask={toggleSubtask}
              onAddSubtask={addSubtask}
              onClose={() => setSelection((s) => ({ ...s, taskId: null }))}
            />
          )}

          {createOpen.open && (
            <CreateTaskModal
              existingTasks={visible}
              defaultArea={createOpen.area}
              onCreate={handleCreateTask}
              onClose={() => setCreateOpen({ open: false })}
            />
          )}

          {process.env.NODE_ENV === 'development' && (
            <button
              type="button"
              onClick={handleRebuildConstellations}
              title="Refazer layout das constelações (limpa posições salvas)"
              className="glass pointer-events-auto fixed bottom-5 right-[216px] z-30 hidden w-fit items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-300/25 px-3.5 py-2 text-[11px] font-medium text-amber-100/90 transition hover:border-amber-300/50 hover:bg-white/10 sm:flex"
            >
              <RotateCcw className="size-3.5" />
              Refazer constelações
            </button>
          )}
        </div>
      </main>
    </MotionConfig>
  )
}
