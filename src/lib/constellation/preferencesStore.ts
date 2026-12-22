export interface SkyPreferences {
  warp: boolean
  minimap: boolean
  sectorGrid: boolean
  taskLabels: boolean
}

const STORAGE_KEY = 'constellar:sky-preferences:v1'

const DEFAULT_PREFS: SkyPreferences = {
  warp: true,
  minimap: true,
  sectorGrid: true,
  taskLabels: false,
}

let memory: SkyPreferences = { ...DEFAULT_PREFS }
let hydrated = false
const listeners = new Set<() => void>()

function readStorage(): SkyPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw) as Partial<SkyPreferences>
    return {
      warp: typeof parsed.warp === 'boolean' ? parsed.warp : DEFAULT_PREFS.warp,
      minimap: typeof parsed.minimap === 'boolean' ? parsed.minimap : DEFAULT_PREFS.minimap,
      sectorGrid: typeof parsed.sectorGrid === 'boolean' ? parsed.sectorGrid : DEFAULT_PREFS.sectorGrid,
      taskLabels: typeof parsed.taskLabels === 'boolean' ? parsed.taskLabels : DEFAULT_PREFS.taskLabels,
    }
  } catch {
    return DEFAULT_PREFS
  }
}

function emit() {
  for (const cb of listeners) cb()
}

export const preferencesStore = {
  getSnapshot(): SkyPreferences {
    if (!hydrated && typeof window !== 'undefined') {
      memory = readStorage()
      hydrated = true
    }
    return memory
  },
  subscribe(cb: () => void): () => void {
    listeners.add(cb)
    return () => listeners.delete(cb)
  },
  setPref<K extends keyof SkyPreferences>(key: K, value: SkyPreferences[K]) {
    memory = { ...preferencesStore.getSnapshot(), [key]: value }
    hydrated = true
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory))
      } catch {
        // ignore storage quota errors
      }
    }
    emit()
  },
}