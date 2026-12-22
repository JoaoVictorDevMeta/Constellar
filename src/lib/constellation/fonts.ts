import type { FontPresetId } from './types'

export interface FontPreset {
  id: FontPresetId
  name: string
  uiLabel: string
  displayLabel: string
  monoLabel: string
  labelWeight: number
  labelTracking: string
  sampleTitle: string
  sampleMeta: string
}

export const FONT_PRESETS: readonly FontPreset[] = [
  {
    id: 'normal',
    name: 'Padrão',
    uiLabel: 'Geist',
    displayLabel: 'Geist',
    monoLabel: 'Geist Mono',
    labelWeight: 200,
    labelTracking: '0.28em',
    sampleTitle: 'Prova P2 de Cálculo II',
    sampleMeta: '14:30 · Setor C-4',
  },
  {
    id: 'ops',
    name: 'Operação Espacial',
    uiLabel: 'Chakra Petch',
    displayLabel: 'Chakra Petch',
    monoLabel: 'Share Tech Mono',
    labelWeight: 300,
    labelTracking: '0.3em',
    sampleTitle: 'Prova P2 de Cálculo II',
    sampleMeta: '14:30 · Setor C-4',
  },
  {
    id: 'astral',
    name: 'Astral',
    uiLabel: 'Cormorant Garamond',
    displayLabel: 'Cinzel',
    monoLabel: 'Cormorant Garamond',
    labelWeight: 400,
    labelTracking: '0.4em',
    sampleTitle: 'Prova P2 de Cálculo II',
    sampleMeta: '14:30 · Setor C-4',
  },
  {
    id: 'scifi',
    name: 'Display Sci-Fi',
    uiLabel: 'Exo 2',
    displayLabel: 'Orbitron',
    monoLabel: 'Orbitron',
    labelWeight: 400,
    labelTracking: '0.32em',
    sampleTitle: 'Prova P2 de Cálculo II',
    sampleMeta: '14:30 · Setor C-4',
  },
  {
    id: 'cosmos',
    name: 'Cosmos',
    uiLabel: 'Space Grotesk',
    displayLabel: 'Space Grotesk',
    monoLabel: 'Space Grotesk',
    labelWeight: 300,
    labelTracking: '0.3em',
    sampleTitle: 'Prova P2 de Cálculo II',
    sampleMeta: '14:30 · Setor C-4',
  },
] as const

export const FONT_IDS = FONT_PRESETS.map((p) => p.id) as FontPresetId[]