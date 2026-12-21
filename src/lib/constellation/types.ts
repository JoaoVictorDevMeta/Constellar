/**
 * Tipos do "céu". São independentes do Prisma de propósito:
 * a camada visual não conhece o banco, só recebe SkyTask/SkyLink.
 * O adaptador Task (Prisma) → SkyTask fica em lib/constellation/adapters (próximo passo).
 */

export type SkyTaskStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE' | 'CANCELED'
export type SkyAreaKind = 'ACADEMIC' | 'WORK' | 'PERSONAL'

export interface SkyTask {
  id: string
  title: string
  status: SkyTaskStatus
  /** ISO 8601 (UTC). */
  dueAt: string | null
  areaName?: string
  areaKind?: SkyAreaKind
}

/** Ligação entre duas tasks. Tasks ligadas (direta ou indiretamente) formam uma constelação. */
export interface SkyLink {
  from: string
  to: string
}

export interface Point {
  x: number
  y: number
}

/** Componente conexo do grafo de tasks. Uma task sem ligações é uma constelação de 1 estrela. */
export interface Constellation {
  /** Menor id entre os membros — estável enquanto o grupo não muda. */
  id: string
  /** Ordem de busca em largura a partir do id mais baixo (usada na animação de "formação"). */
  taskIds: string[]
  edges: SkyLink[]
}
