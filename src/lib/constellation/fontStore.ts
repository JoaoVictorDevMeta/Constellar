import { FONT_IDS } from './fonts'
import type { FontPresetId } from './types'

const STORAGE_KEY = 'constellar-font'
const DEFAULT_FONT: FontPresetId = 'normal'
const VALID_FONTS = new Set<string>(FONT_IDS)

let memory: FontPresetId = DEFAULT_FONT
let hydrated = false
const listeners = new Set<() => void>()

function isValidFont(value: unknown): value is FontPresetId {
  return typeof value === 'string' && VALID_FONTS.has(value)
}

function readStorage(): FontPresetId {
  if (typeof window === 'undefined') return DEFAULT_FONT
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return isValidFont(raw) ? raw : DEFAULT_FONT
  } catch {
    return DEFAULT_FONT
  }
}

function applyDom(font: FontPresetId) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-font', font)
}

function emit() {
  for (const cb of listeners) cb()
}

export const fontStore = {
  getSnapshot(): FontPresetId {
    if (!hydrated && typeof window !== 'undefined') {
      memory = readStorage()
      hydrated = true
    }
    return memory
  },
  getServerSnapshot(): FontPresetId {
    return DEFAULT_FONT
  },
  subscribe(cb: () => void): () => void {
    listeners.add(cb)
    return () => listeners.delete(cb)
  },
  syncFromStorage() {
    const next = readStorage()
    hydrated = true
    if (next !== memory) {
      memory = next
      emit()
    }
    applyDom(next)
  },
  setFont(font: FontPresetId) {
    if (!isValidFont(font)) return
    memory = font
    hydrated = true
    applyDom(font)
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, font)
      } catch {
        /* ignore storage errors */
      }
    }
    emit()
  },
}
