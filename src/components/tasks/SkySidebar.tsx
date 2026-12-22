'use client'

import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Menu, Plus, Search, Sparkles } from 'lucide-react'
import type { SkyTask } from '@/lib/constellation/types'

interface Props {
  tasks: SkyTask[]
  selectedId: string | null
  activeCategory: string | null
  constellationPositionLabel: string | null
  showLabels: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onToggleLabels: () => void
  onSelectTask: (id: string) => void
  onOpenCreate: (defaultArea?: string) => void
  onSelectCategory: (category: string | null) => void
  onStepConstellation: (delta: number) => void
  onOpenSearch?: () => void
}

export function SkySidebar({
  tasks,
  selectedId,
  activeCategory,
  constellationPositionLabel,
  showLabels,
  open: controlledOpen,
  onOpenChange,
  onToggleLabels,
  onSelectTask,
  onOpenCreate,
  onSelectCategory,
  onStepConstellation,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(true)
  const open = controlledOpen ?? internalOpen
  const setOpen = (next: boolean) => {
    setInternalOpen(next)
    onOpenChange?.(next)
  }
  const [query, setQuery] = useState('')

  const grouped = useMemo(() => {
    const map = new Map<string, SkyTask[]>()
    for (const t of tasks) {
      const cat = t.areaName || 'Sem categoria'
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat)!.push(t)
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
  }, [tasks])

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return grouped
    return grouped
      .map(([cat, list]) => {
        if (cat.toLowerCase().includes(q)) return [cat, list] as const
        const matches = list.filter((t) => t.title.toLowerCase().includes(q))
        return matches.length > 0 ? ([cat, matches] as const) : null
      })
      .filter((x): x is readonly [string, SkyTask[]] => x !== null)
  }, [grouped, query])

  const currentTasks = activeCategory
    ? (grouped.find(([cat]) => cat === activeCategory)?.[1] ?? [])
    : []

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu de categorias"
          className="glass pointer-events-auto fixed left-4 top-24 z-30 flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-white/90 transition-colors hover:bg-white/10"
        >
          <Menu className="size-4" />
          Constelações
        </button>
      )}

      <aside
        aria-label="Navegação de constelações e tarefas"
        className={`glass pointer-events-auto fixed bottom-14 left-4 top-24 z-30 flex w-80 flex-col rounded-2xl p-4 transition-[transform,opacity] duration-300 ease-out ${
          open ? 'translate-x-0 opacity-100' : 'pointer-events-none -translate-x-[120%] opacity-0'
        }`}
      >
        <div className="flex items-center justify-between gap-2 pb-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <Sparkles className="size-4 shrink-0 text-sky-300/85" />
            <span className="truncate font-display text-sm font-medium tracking-[0.08em] text-sky-100/90">
              {activeCategory ?? 'Constelações'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {constellationPositionLabel && (
              <span className="mr-1 font-mono text-[10px] text-slate-300">
                {constellationPositionLabel}
              </span>
            )}
            <button
              type="button"
              onClick={() => onStepConstellation(-1)}
              title="Constelação anterior ([)"
              aria-label="Constelação anterior"
              className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => onStepConstellation(1)}
              title="Próxima constelação (])"
              aria-label="Próxima constelação"
              className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronRight className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Recolher menu"
              className="ml-0.5 rounded-lg px-2 py-0.5 text-base leading-none text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              ×
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenCreate(activeCategory ?? undefined)}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-300/25 bg-sky-400/12 py-2.5 text-sm font-medium text-sky-100 transition-colors hover:border-sky-300/45 hover:bg-sky-400/20"
        >
          <Plus className="size-4" />
          Nova estrela
        </button>

        <label className="relative mb-3 block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar constelação ou tarefa…"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-400 focus:border-sky-300/45 focus:outline-none"
          />
        </label>

        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
          <span className="text-sm text-slate-200">Nomes no céu</span>
          <button
            type="button"
            role="switch"
            aria-checked={showLabels}
            onClick={onToggleLabels}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              showLabels ? 'bg-sky-400/80' : 'bg-white/15'
            }`}
          >
            <span
              className={`inline-block size-4 transform rounded-full bg-white transition-transform ${
                showLabels ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {activeCategory ? (
            <>
              <button
                type="button"
                onClick={() => onSelectCategory(null)}
                className="mb-2 flex items-center gap-1.5 text-xs font-medium text-sky-200/80 transition-colors hover:text-white"
              >
                <ChevronLeft className="size-4" /> Todas as constelações
              </button>
              {currentTasks.map((t) => {
                const done = t.status === 'DONE'
                const selected = t.id === selectedId
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTask(t.id)}
                    className={`group flex w-full flex-col gap-1 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      selected
                        ? 'border-sky-300/35 bg-sky-400/15 text-white'
                        : 'border-transparent bg-white/[0.025] text-slate-200 hover:border-white/10 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`size-2.5 shrink-0 rounded-full ${
                          done ? 'bg-sky-300/70' : t.priority === 'URGENT' ? 'bg-red-400' : 'bg-amber-200'
                        }`}
                      />
                      <span className={`truncate text-sm ${done ? 'line-through opacity-55' : ''}`}>
                        {t.title}
                      </span>
                    </div>
                  </button>
                )
              })}
            </>
          ) : (
            filteredGroups.map(([cat, list]) => {
              const done = list.filter((t) => t.status === 'DONE').length
              const pct = list.length ? Math.round((done / list.length) * 100) : 0
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className="group w-full rounded-xl border border-transparent bg-white/[0.025] px-3.5 py-3 text-left transition-colors hover:border-white/10 hover:bg-white/[0.06]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-slate-100">{cat}</span>
                    <span className="flex shrink-0 items-center gap-1 text-xs text-slate-300">
                      {done}/{list.length}
                      <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-sky-300/75 transition-[width] duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              )
            })
          )}
        </div>

        <p className="mt-3 border-t border-white/10 pt-2.5 text-[10px] text-slate-400">
          Setas · [ ] · + - 0 · N · / · Esc
        </p>
      </aside>
    </>
  )
}