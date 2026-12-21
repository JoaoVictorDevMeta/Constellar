'use client'

import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Menu } from 'lucide-react'
import type { SkyTask } from '@/lib/constellation/types'

interface Props {
  tasks: SkyTask[]
  selectedId: string | null
  showLabels: boolean
  onToggleLabels: () => void
  onSelectTask: (id: string) => void
}

export function SkySidebar({
  tasks,
  selectedId,
  showLabels,
  onToggleLabels,
  onSelectTask,
}: Props) {
  const [open, setOpen] = useState(true)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const grouped = useMemo(() => {
    const map = new Map<string, SkyTask[]>()
    for (const t of tasks) {
      const cat = t.areaName || 'Sem categoria'
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat)!.push(t)
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
  }, [tasks])

  const currentTasks = activeCategory
    ? (grouped.find(([cat]) => cat === activeCategory)?.[1] ?? [])
    : tasks

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu de categorias"
          className="glass pointer-events-auto absolute left-5 top-28 z-20 flex items-center gap-2 rounded-full px-3.5 py-2 text-xs text-white/85 transition hover:bg-white/10"
        >
          <Menu className="size-4" />
          Navegar
        </button>
      )}

      <aside
        aria-label="Navegação de categorias e tarefas"
        className={`glass pointer-events-auto absolute left-4 top-28 bottom-16 z-20 flex w-64 flex-col rounded-2xl p-3 transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-[120%]'
        }`}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <span className="text-[11px] uppercase tracking-[0.2em] text-sky-200/60">
            {activeCategory ?? 'Categorias'}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Recolher menu"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft className="size-4" />
          </button>
        </div>

        {/* Switch para pré-exibir nomes na constelação */}
        <div className="flex items-center justify-between border-b border-white/10 py-2.5">
          <span className="text-xs text-slate-300">Nomes no céu</span>
          <button
            type="button"
            role="switch"
            aria-checked={showLabels}
            onClick={onToggleLabels}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              showLabels ? 'bg-sky-400/80' : 'bg-white/15'
            }`}
          >
            <span
              className={`inline-block size-3.5 transform rounded-full bg-white transition-transform ${
                showLabels ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Lista de Categorias ou Tasks */}
        <div className="mt-2 flex-1 overflow-y-auto pr-1">
          {activeCategory ? (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className="mb-2 flex items-center gap-1 text-[11px] text-sky-200/70 hover:text-white"
              >
                <ChevronLeft className="size-3.5" /> Voltar às categorias
              </button>
              {currentTasks.map((t) => {
                const done = t.status === 'DONE'
                const selected = t.id === selectedId
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTask(t.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      selected
                        ? 'bg-sky-400/20 text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span
                      className={`size-2 shrink-0 rounded-full ${
                        done ? 'bg-sky-300/70' : 'bg-amber-200'
                      }`}
                    />
                    <span className={`truncate ${done ? 'line-through opacity-60' : ''}`}>
                      {t.title}
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="space-y-1">
              {grouped.map(([cat, list]) => {
                const pending = list.filter((t) => t.status !== 'DONE').length
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat)
                      if (list[0]) onSelectTask(list[0].id)
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-200 transition hover:bg-white/10"
                  >
                    <span className="truncate">{cat}</span>
                    <span className="flex items-center gap-1 text-[10px] text-slate-400">
                      {pending}/{list.length}
                      <ChevronRight className="size-3.5" />
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </aside>
    </>
  )
}