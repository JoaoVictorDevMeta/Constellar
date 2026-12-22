import type { Point } from './types'

/**
 * Guarda as posições já sorteadas para o céu não "embaralhar" quando uma task nova aparece.
 *
 * Hoje: memória + localStorage (só no browser).
 * Depois: trocar por colunas no banco (Task.skyX / Task.skyY) preenchidas na criação da task.
 * A interface (snapshot/commit) não muda.
 */

const KEY = 'constellar:sky-positions:v2'

let memory: Record<string, Point> | null = null

function readStorage(): Record<string, Point> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Record<string, Point>) : {}
  } catch {
    return {}
  }
}

export const positionStore = {
  snapshot(): Record<string, Point> {
    if (memory === null) memory = readStorage()
    return memory
  },
  commit(positions: Record<string, Point>) {
    memory = positions
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(KEY, JSON.stringify(positions))
    } catch {
      /* quota/privado: segue só em memória */
    }
  },
  clear() {
    memory = {}
    if (typeof window !== 'undefined') window.localStorage.removeItem(KEY)
  },
}
