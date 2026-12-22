export type SkyTaskStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE' | 'CANCELED'
export type SkyAreaKind = 'ACADEMIC' | 'WORK' | 'PERSONAL'
export type SkyTaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

export interface SkySubtask {
  id: string
  title: string
  done: boolean
}

export interface SkyTask {
  id: string
  title: string
  description?: string
  status: SkyTaskStatus
  priority?: SkyTaskPriority
  estimatedMinutes?: number
  tags?: string[]
  subtasks?: SkySubtask[]
  dueAt: string | null
  areaName?: string
  areaKind?: SkyAreaKind
}

export interface SkyLink {
  from: string
  to: string
}

export interface Point {
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
}

export interface Bounds {
  left: number
  top: number
  right: number
  bottom: number
}

export interface Constellation {
  id: string
  taskIds: string[]
  edges: SkyLink[]
}

export interface SelectionState {
  categoryKey: string | null
  constellationId: string | null
  taskId: string | null
}

export type ThemeId = 'atual' | 'holo' | 'aurora'
export type FontPresetId = 'normal' | 'ops' | 'astral' | 'scifi' | 'cosmos'