import { STAR } from './config'
import type { SkyTask } from './types'

const DAY_MS = 86_400_000
const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

export interface StarAppearance {
  done: boolean
  overdue: boolean
  /** 0 (sem pressa) → 1 (vencendo/atrasada). */
  urgency: number
  spikeRadius: number
  glowRadius: number
  glowOpacity: number
}

/** Traduz o estado da task em parâmetros visuais. Prazo perto = brilha mais; atrasada = avermelhada. */
export function getAppearance(task: SkyTask, now: number): StarAppearance {
  const done = task.status === 'DONE'
  const due = task.dueAt ? Date.parse(task.dueAt) : Number.NaN
  const hasDue = Number.isFinite(due)
  const days = hasDue ? (due - now) / DAY_MS : Infinity

  const overdue = !done && hasDue && days < 0
  const urgency = done || !hasDue ? 0 : overdue ? 1 : clamp01(1 - days / STAR.urgencyWindowDays)

  const p = STAR.pending
  return {
    done,
    overdue,
    urgency,
    spikeRadius: p.spikeRadius + p.urgencyBonus * urgency,
    glowRadius: p.glowRadius + 10 * urgency,
    glowOpacity: Math.min(1, p.glowOpacity + p.glowUrgencyBonus * urgency),
  }
}
