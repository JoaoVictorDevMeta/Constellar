'use client'

import { useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import styles from '@/components/constellation/constellation.module.css'
import type { SkyAreaKind, SkyTask, SkyTaskPriority } from '@/lib/constellation/types'

interface Props {
  existingTasks: SkyTask[]
  defaultArea?: string
  onCreate: (task: SkyTask, connectToId: string | null) => void
  onClose: () => void
}

export function CreateTaskModal({ existingTasks, defaultArea, onCreate, onClose }: Props) {
  const [title, setTitle] = useState('')
  const [areaName, setAreaName] = useState(defaultArea ?? '')
  const [areaKind, setAreaKind] = useState<SkyAreaKind>('ACADEMIC')
  const [priority, setPriority] = useState<SkyTaskPriority>('MEDIUM')
  const [estimatedMinutes, setEstimatedMinutes] = useState('45')
  const [dueDate, setDueDate] = useState('')
  const [connectToId, setConnectToId] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const id = `t-${Date.now().toString(36)}`
    const task: SkyTask = {
      id,
      title: title.trim(),
      status: 'PENDING',
      areaName: areaName.trim() || 'Geral',
      areaKind,
      priority,
      estimatedMinutes: Number(estimatedMinutes) || undefined,
      dueAt: dueDate ? new Date(dueDate).toISOString() : null,
      subtasks: [],
    }
    onCreate(task, connectToId || null)
    onClose()
  }

  return (
    <div
      className={`${styles.backdropEnter} pointer-events-auto fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-xs`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <form
        onSubmit={handleSubmit}
        className={`${styles.modalEnter} glass w-full max-w-md rounded-2xl p-5`}
      >
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-sky-300" />
            <h2 className="font-display text-lg text-white">Nova estrela</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block text-slate-400">Título</label>
            <input
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Resolver lista de Física"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-white placeholder:text-slate-500 focus:border-sky-300/50 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-slate-400">Constelação (categoria)</label>
              <input
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                placeholder="Ex.: Cálculo II"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-white placeholder:text-slate-500 focus:border-sky-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">Área</label>
              <select
                value={areaKind}
                onChange={(e) => setAreaKind(e.target.value as SkyAreaKind)}
                className="w-full rounded-xl border border-white/10 bg-[#0a0f1f] px-3 py-2 text-white focus:border-sky-300/50 focus:outline-none"
              >
                <option value="ACADEMIC">Estudos</option>
                <option value="WORK">Trabalho</option>
                <option value="PERSONAL">Pessoal</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-slate-400">Prioridade</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as SkyTaskPriority)}
                className="w-full rounded-xl border border-white/10 bg-[#0a0f1f] px-2.5 py-2 text-white focus:border-sky-300/50 focus:outline-none"
              >
                <option value="LOW">Baixa</option>
                <option value="MEDIUM">Média</option>
                <option value="HIGH">Alta</option>
                <option value="URGENT">Urgente</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-slate-400">Tempo (min)</label>
              <input
                type="number"
                min="5"
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-white focus:border-sky-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">Prazo</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2 text-white focus:border-sky-300/50 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Conectar à estrela (opcional)</label>
            <select
              value={connectToId}
              onChange={(e) => setConnectToId(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0a0f1f] px-3 py-2 text-white focus:border-sky-300/50 focus:outline-none"
            >
              <option value="">Nenhuma (estrela isolada)</option>
              {existingTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.areaName ? `[${t.areaName}] ` : ''}
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="mt-5 w-full rounded-xl border border-sky-300/35 bg-sky-400/20 py-2.5 text-xs font-medium text-white transition hover:bg-sky-400/30"
        >
          Acender estrela
        </button>
      </form>
    </div>
  )
}