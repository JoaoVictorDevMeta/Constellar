'use client'

import { useCallback, useMemo, useState } from 'react'
import { ConstellationLayer } from '@/components/constellation/ConstellationLayer'
import { SkyScene } from '@/components/constellation/SkyScene'
import { buildConstellations } from '@/lib/constellation/graph'
import type { SkyLink, SkyTask } from '@/lib/constellation/types'
import { SkyHeader } from './SkyHeader'
import { SkyLegend } from './SkyLegend'
import { SkySidebar } from './SkySidebar'
import { TaskDetailCard } from './TaskDetailCard'

interface Props {
  initialTasks: SkyTask[]
  links: SkyLink[]
}

export function TasksScene({ initialTasks, links }: Props) {
  const [tasks, setTasks] = useState(initialTasks)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showLabels, setShowLabels] = useState(false)
  const [focusTarget, setFocusTarget] = useState<{ id: string; nonce: number } | null>(null)
  const [now] = useState(() => Date.now())

  const visible = useMemo(() => tasks.filter((t) => t.status !== 'CANCELED'), [tasks])
  const selected = visible.find((t) => t.id === selectedId) ?? null

  const stats = useMemo(() => {
    const done = visible.filter((t) => t.status === 'DONE').length
    return {
      done,
      pending: visible.length - done,
      constellations: buildConstellations(visible, links).length,
    }
  }, [visible, links])

  const toggleDone = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: t.status === 'DONE' ? 'PENDING' : 'DONE' } : t)),
    )
  }, [])

  const handleSelectFromSidebar = useCallback((id: string) => {
    setSelectedId(id)
    setFocusTarget({ id, nonce: Date.now() })
  }, [])

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <SkyScene onBackgroundClick={() => setSelectedId(null)}>
        <ConstellationLayer
          tasks={visible}
          links={links}
          selectedId={selectedId}
          onSelect={setSelectedId}
          showLabels={showLabels}
          focusTarget={focusTarget}
          now={now}
        />
      </SkyScene>

      <SkyHeader {...stats} />

      <SkySidebar
        tasks={visible}
        selectedId={selectedId}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onSelectTask={handleSelectFromSidebar}
      />

      <SkyLegend />

      {visible.length === 0 && (
        <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-slate-400">
          Seu céu está vazio. Crie a primeira tarefa para acender uma estrela.
        </p>
      )}

      {selected && (
        <TaskDetailCard
          task={selected}
          now={now}
          onToggleDone={toggleDone}
          onClose={() => setSelectedId(null)}
        />
      )}
    </main>
  )
}