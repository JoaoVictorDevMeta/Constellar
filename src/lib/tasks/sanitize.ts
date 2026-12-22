import type {
  SkyAreaKind,
  SkySubtask,
  SkyTask,
  SkyTaskPriority,
  SkyTaskStatus,
} from '@/lib/constellation/types'

export type TaskPriority = SkyTaskPriority

const VALID_PRIORITIES = new Set<SkyTaskPriority>(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
const VALID_STATUSES = new Set<SkyTaskStatus>(['PENDING', 'IN_PROGRESS', 'DONE', 'CANCELED'])
const VALID_AREA_KINDS = new Set<SkyAreaKind>(['ACADEMIC', 'WORK', 'PERSONAL'])

export function sanitizeTasks(rawTasks: unknown): SkyTask[] {
  if (!Array.isArray(rawTasks)) return []

  const byId = new Map<string, SkyTask>()
  const usedIds = new Set<string>()

  rawTasks.forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const candidate = item as Record<string, unknown>

    const rawBaseId =
      typeof candidate.id === 'string' && candidate.id.trim().length > 0
        ? candidate.id.trim()
        : `task-fallback-${index}`
    let baseId = rawBaseId
    let duplicateSuffix = 1
    while (usedIds.has(baseId)) {
      baseId = `${rawBaseId}-dup-${duplicateSuffix}`
      duplicateSuffix += 1
    }
    usedIds.add(baseId)

    const seenSubIds = new Set<string>()
    const subtasksRaw = Array.isArray(candidate.subtasks) ? candidate.subtasks : []
    const subtasks: SkySubtask[] = subtasksRaw
      .filter((subtask): subtask is Record<string, unknown> => Boolean(subtask && typeof subtask === 'object'))
      .map((subtask, subtaskIndex) => {
        const rawSubId =
          typeof subtask.id === 'string' && subtask.id.trim().length > 0
            ? subtask.id.trim()
            : `${baseId}-sub-${subtaskIndex}`
        let subId = rawSubId
        let suffix = 1
        while (seenSubIds.has(subId)) {
          subId = `${rawSubId}-dup-${subtaskIndex}-${suffix}`
          suffix += 1
        }
        seenSubIds.add(subId)
        return {
          id: subId,
          title:
            typeof subtask.title === 'string' && subtask.title.trim()
              ? subtask.title.trim()
              : 'Subtarefa',
          done: Boolean(subtask.done),
        }
      })

    const normalized: SkyTask = {
      id: baseId,
      title:
        typeof candidate.title === 'string' && candidate.title.trim()
          ? candidate.title.trim()
          : `Tarefa ${index + 1}`,
      description:
        typeof candidate.description === 'string' && candidate.description.trim()
          ? candidate.description.trim()
          : undefined,
      status:
        typeof candidate.status === 'string' && VALID_STATUSES.has(candidate.status as SkyTaskStatus)
          ? (candidate.status as SkyTaskStatus)
          : 'PENDING',
      priority:
        typeof candidate.priority === 'string' && VALID_PRIORITIES.has(candidate.priority as SkyTaskPriority)
          ? (candidate.priority as SkyTaskPriority)
          : undefined,
      estimatedMinutes:
        typeof candidate.estimatedMinutes === 'number' && Number.isFinite(candidate.estimatedMinutes)
          ? candidate.estimatedMinutes
          : undefined,
      tags: Array.isArray(candidate.tags)
        ? Array.from(
            new Set(
              candidate.tags
                .filter((tag): tag is string => typeof tag === 'string')
                .map((tag) => tag.trim())
                .filter(Boolean),
            ),
          )
        : [],
      subtasks,
      dueAt: typeof candidate.dueAt === 'string' ? candidate.dueAt : null,
      areaName:
        typeof candidate.areaName === 'string' && candidate.areaName.trim()
          ? candidate.areaName.trim()
          : undefined,
      areaKind:
        typeof candidate.areaKind === 'string' && VALID_AREA_KINDS.has(candidate.areaKind as SkyAreaKind)
          ? (candidate.areaKind as SkyAreaKind)
          : undefined,
    }

    const existing = byId.get(baseId)
    if (!existing) {
      byId.set(baseId, normalized)
      return
    }

    const mergedSubtasks = new Map<string, SkySubtask>()
    for (const subtask of existing.subtasks ?? []) mergedSubtasks.set(subtask.id, subtask)
    for (const subtask of normalized.subtasks ?? []) {
      mergedSubtasks.set(subtask.id, subtask)
    }

    byId.set(baseId, {
      ...existing,
      ...normalized,
      description: normalized.description ?? existing.description,
      priority: normalized.priority ?? existing.priority,
      estimatedMinutes: normalized.estimatedMinutes ?? existing.estimatedMinutes,
      tags: Array.from(new Set([...(existing.tags ?? []), ...(normalized.tags ?? [])])),
      subtasks: Array.from(mergedSubtasks.values()),
      dueAt: normalized.dueAt ?? existing.dueAt,
      areaName: normalized.areaName ?? existing.areaName,
      areaKind: normalized.areaKind ?? existing.areaKind,
      status:
        existing.status === 'DONE' || normalized.status === 'DONE'
          ? 'DONE'
          : existing.status === 'CANCELED' || normalized.status === 'CANCELED'
            ? 'CANCELED'
            : existing.status === 'IN_PROGRESS' || normalized.status === 'IN_PROGRESS'
              ? 'IN_PROGRESS'
              : 'PENDING',
    })
  })

  return Array.from(byId.values())
}