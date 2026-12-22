'use client'

import { useState } from 'react'
import { CheckCircle2, Circle, Clock, Plus, Tag, X } from 'lucide-react'
import styles from '@/components/constellation/constellation.module.css'
import type { SkyTask } from '@/lib/constellation/types'
import { formatDueDate, formatDueLabel } from '@/lib/domain/dates'

interface Props {
  task: SkyTask
  now: number
  onToggleDone: (id: string) => void
  onToggleSubtask: (taskId: string, subtaskId: string) => void
  onAddSubtask: (taskId: string, title: string) => void
  onClose: () => void
}

const PRIORITY_LABEL: Record<NonNullable<SkyTask['priority']>, { label: string; cls: string }> = {
  LOW: { label: 'Baixa', cls: 'bg-slate-500/20 text-slate-300' },
  MEDIUM: { label: 'Média', cls: 'bg-sky-500/20 text-sky-200' },
  HIGH: { label: 'Alta', cls: 'bg-amber-500/20 text-amber-200' },
  URGENT: { label: 'Urgente', cls: 'bg-red-500/20 text-red-200' },
}

export function TaskDetailPanel({
  task,
  now,
  onToggleDone,
  onToggleSubtask,
  onAddSubtask,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'overview' | 'subtasks'>('overview')
  const [newSubtask, setNewSubtask] = useState('')

  const done = task.status === 'DONE'
  const subtasks = task.subtasks ?? []
  const doneSub = subtasks.filter((s) => s.done).length
  const pct = subtasks.length ? Math.round((doneSub / subtasks.length) * 100) : 0
  const priority = PRIORITY_LABEL[task.priority ?? 'MEDIUM']

  const submitSubtask = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = newSubtask.trim()
    if (!clean) return
    onAddSubtask(task.id, clean)
    setNewSubtask('')
  }

  return (
    <aside
      aria-label={`Detalhes: ${task.title}`}
      className={`${styles.drawerEnter} glass pointer-events-auto fixed right-4 top-24 bottom-20 z-30 flex w-[min(92vw,360px)] flex-col rounded-2xl p-4`}
    >
      {/* Topo */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.22em] text-sky-200/60">
            {task.areaName || 'Geral'}
          </p>
          <h2 className="mt-1 font-display text-xl leading-snug text-white/95">{task.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes"
          className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Badges */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
        <span className={`rounded-full px-2.5 py-0.5 ${priority.cls}`}>{priority.label}</span>
        {task.estimatedMinutes && (
          <span className="flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-0.5 text-slate-300">
            <Clock className="size-3" /> {task.estimatedMinutes} min
          </span>
        )}
      </div>

      {/* Abas */}
      <div className="mt-4 flex gap-1 rounded-xl bg-white/[0.04] p-1">
        {(['overview', 'subtasks'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 rounded-lg py-1.5 text-xs transition ${
              tab === t ? 'bg-white/15 font-medium text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t === 'overview' ? 'Resumo' : `Subtasks (${doneSub}/${subtasks.length})`}
          </button>
        ))}
      </div>

      {/* Conteúdo */}
      <div className="mt-4 flex-1 overflow-y-auto pr-1">
        {tab === 'overview' ? (
          <div className="space-y-4 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Prazo</p>
              <p className="mt-1 text-slate-200">
                {formatDueLabel(task.dueAt, now, done)}
                {task.dueAt && !done ? ` · ${formatDueDate(task.dueAt)}` : ''}
              </p>
            </div>

            {task.description && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Descrição</p>
                <p className="mt-1 leading-relaxed text-slate-300">{task.description}</p>
              </div>
            )}

            {task.tags && task.tags.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Tags</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {task.tags.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-sky-200/80"
                    >
                      <Tag className="size-2.5" /> {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {subtasks.length > 0 && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-sky-300/80 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}

            <div className="space-y-1.5">
              {subtasks.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onToggleSubtask(task.id, s.id)}
                  className="flex w-full items-center gap-2.5 rounded-xl bg-white/[0.03] px-3 py-2 text-left text-xs transition hover:bg-white/[0.08]"
                >
                  {s.done ? (
                    <CheckCircle2 className="size-4 shrink-0 text-sky-300" />
                  ) : (
                    <Circle className="size-4 shrink-0 text-slate-500" />
                  )}
                  <span className={s.done ? 'text-slate-400 line-through' : 'text-slate-200'}>
                    {s.title}
                  </span>
                </button>
              ))}
            </div>

            <form onSubmit={submitSubtask} className="flex gap-2">
              <input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Adicionar subtask…"
                className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-300/40 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Adicionar subtask"
                className="rounded-xl border border-white/10 bg-white/[0.08] px-2.5 text-white transition hover:bg-white/15"
              >
                <Plus className="size-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Ação principal */}
      <button
        type="button"
        onClick={() => onToggleDone(task.id)}
        className="mt-4 w-full rounded-xl border border-white/10 bg-white/[0.07] py-2.5 text-xs font-medium text-white/95 transition hover:bg-white/15"
      >
        {done ? 'Reabrir tarefa' : 'Concluir tarefa'}
      </button>
    </aside>
  )
}