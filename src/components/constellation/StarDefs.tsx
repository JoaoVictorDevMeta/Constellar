import { memo } from 'react'
import { spikePath } from '@/lib/constellation/starShape'

/** IDs dos gradientes/formas, únicos por instância do SVG. */
export interface SkyIds {
  glow: string
  glowOverdue: string
  spike: string
  spikeOverdue: string
  doneGlow: string
  spikes: string
}

export function makeSkyIds(base: string): SkyIds {
  const b = base.replace(/[^a-zA-Z0-9_-]/g, '')
  return {
    glow: `${b}-glow`,
    glowOverdue: `${b}-glow-od`,
    spike: `${b}-spike`,
    spikeOverdue: `${b}-spike-od`,
    doneGlow: `${b}-done-glow`,
    spikes: `${b}-spikes`,
  }
}

const SPIKES_D = spikePath()

const stop = (offset: string, color: string, opacity: number) => (
  <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />
)

/**
 * Gradientes e forma compartilhados. As cores vêm de CSS variables (globals.css).
 * Variantes "overdue" existem porque var() em <defs> resolve no <defs>, não na estrela que usa.
 */
export const StarDefs = memo(function StarDefs({ ids }: { ids: SkyIds }) {
  return (
    <defs>
      {/* brilho difuso atrás da estrela (o "blur" branco) */}
      <radialGradient id={ids.glow}>
        {stop('0%', 'var(--star-glow)', 0.65)}
        {stop('35%', 'var(--star-glow)', 0.2)}
        {stop('100%', 'var(--star-glow)', 0)}
      </radialGradient>
      <radialGradient id={ids.glowOverdue}>
        {stop('0%', 'var(--star-glow-overdue)', 0.65)}
        {stop('35%', 'var(--star-glow-overdue)', 0.2)}
        {stop('100%', 'var(--star-glow-overdue)', 0)}
      </radialGradient>

      {/* pontas: branco no centro → amarelado → transparente nas pontas */}
      <radialGradient id={ids.spike}>
        {stop('0%', 'var(--star-spike-core)', 1)}
        {stop('30%', 'var(--star-spike-mid)', 0.85)}
        {stop('100%', 'var(--star-spike-rim)', 0)}
      </radialGradient>
      <radialGradient id={ids.spikeOverdue}>
        {stop('0%', 'var(--star-spike-core)', 1)}
        {stop('30%', 'var(--star-spike-mid-overdue)', 0.85)}
        {stop('100%', 'var(--star-spike-rim-overdue)', 0)}
      </radialGradient>

      {/* brilho azul bem discreto da task concluída */}
      <radialGradient id={ids.doneGlow}>
        {stop('0%', 'var(--done-glow)', 0.35)}
        {stop('100%', 'var(--done-glow)', 0)}
      </radialGradient>

      <path id={ids.spikes} d={SPIKES_D} />
    </defs>
  )
})
