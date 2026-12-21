import { formatDueDate, formatDueLabel } from '@/lib/domain/dates'
import type { SkyTask } from '@/lib/constellation/types'

interface Props {
  task: SkyTask
  now: number
  onToggleDone: (id: string) => void
  onClose: () => void
}

/** Detalhe da task selecionada. Por enquanto só alterna concluída/reaberta (estado local). */
export function TaskDetailCard({ task, now, onToggleDone, onClose }: Props) {
  const done = task.status === 'DONE'
  return (
    <section
      aria-label={`Detalhes: ${task.title}`}
      className="glass pointer-events-auto absolute bottom-6 left-1/2 z-20 w-[min(92vw,440px)] -translate-x-1/2 rounded-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {task.areaName && (
            <p className="text-[11px] uppercase tracking-[0.2em] text-sky-200/50">{task.areaName}</p>
          )}
          <h2 className="mt-0.5 font-display text-xl leading-tight text-white/90">{task.title}</h2>
          <p className="mt-1 text-xs text-slate-400">
            {formatDueLabel(task.dueAt, now, done)}
            {task.dueAt && !done ? ` · ${formatDueDate(task.dueAt)}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="rounded-full px-2 text-lg leading-none text-slate-400 transition hover:text-white"
        >
          ×
        </button>
      </div>
      <button
        type="button"
        onClick={() => onToggleDone(task.id)}
        className="mt-4 w-full rounded-xl border border-white/10 bg-white/[0.06] py-2 text-sm text-white/90 transition hover:bg-white/10"
      >
        {done ? 'Reabrir tarefa' : 'Concluir tarefa'}
      </button>
    </section>
  )
}
