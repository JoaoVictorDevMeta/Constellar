'use client'

import { memo, type CSSProperties, type KeyboardEvent } from 'react'
import { STAR, SPIKE_SHAPE } from '@/lib/constellation/config'
import { createRng, range } from '@/lib/constellation/random'
import type { SkyIds } from './StarDefs'
import styles from './constellation.module.css'

type CSSVars = CSSProperties & Record<`--${string}`, string | number>

export interface StarNodeProps {
  id: string
  title: string
  showLabel: boolean
  x: number
  y: number
  done: boolean
  overdue: boolean
  spikeRadius: number
  glowRadius: number
  glowOpacity: number
  /** Atraso (ms) da animação de "formação" da constelação. */
  appearDelay: number
  selected: boolean
  dimmed: boolean
  ariaLabel: string
  ids: SkyIds
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}

/**
 * Uma task no céu.
 *  - A concluir: estrela de pontas (amarelada → branca) com brilho difuso atrás, piscando leve.
 *  - Concluída: círculo pulsando bem de leve, com halo azul escuro translúcido.
 * As duas versões ficam montadas; o CSS faz a transição entre elas quando `done` muda.
 */
function StarNodeBase({
  id, title, showLabel, x, y, done, overdue, spikeRadius, glowRadius, glowOpacity, appearDelay,
  selected, dimmed, ariaLabel, ids, onSelect, onHover,
}: StarNodeProps) {
  // "acaso" estável por task: duração/atraso do piscar e leve rotação
  const rng = createRng(id)
  const twinkleDur = range(rng, STAR.twinkleSeconds[0], STAR.twinkleSeconds[1])
  const twinkleDelay = range(rng, 0, 4)
  const rotation = range(rng, -STAR.rotationJitterDeg, STAR.rotationJitterDeg)
  const pulseDelay = range(rng, 0, 4)

  const spikeScale = spikeRadius / SPIKE_SHAPE.radius

  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect(id)
    }
  }

  return (
    <g
      className={styles.node}
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
      data-done={done}
      data-overdue={overdue}
      data-selected={selected}
      data-dimmed={dimmed}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-pressed={selected}
      onPointerEnter={() => onHover(id)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(id)}
      onBlur={() => onHover(null)}
      onClick={() => onSelect(id)}
      onKeyDown={onKeyDown}
    >
      <circle className={styles.hit} r={STAR.hitRadius} />

      <g
        className={styles.appear}
        style={{ '--appear-delay': `${Math.round(appearDelay)}ms` } as CSSVars}
      >
        {/* ── a concluir: estrela de pontas ── */}
        <g className={styles.starLayer}>
          <g
            className={styles.twinkle}
            style={{ '--tw-dur': `${twinkleDur.toFixed(2)}s`, '--tw-delay': `${twinkleDelay.toFixed(2)}s` } as CSSVars}
          >
            <circle r={glowRadius} fill={`url(#${overdue ? ids.glowOverdue : ids.glow})`} opacity={glowOpacity} />
            <use
              href={`#${ids.spikes}`}
              transform={`rotate(${rotation.toFixed(1)}) scale(${spikeScale.toFixed(3)})`}
              fill={`url(#${overdue ? ids.spikeOverdue : ids.spike})`}
            />
            <circle r={STAR.pending.coreRadius} className={styles.starCore} />
          </g>
        </g>

        {/* ── concluída: círculo pulsando + halo azul escuro ── */}
        <g className={styles.doneLayer}>
          <circle r={STAR.done.haloRadius * 2} fill={`url(#${ids.doneGlow})`} />
          <circle r={STAR.done.haloRadius} className={styles.halo} />
          <g className={styles.pulse} style={{ '--pulse-delay': `${pulseDelay.toFixed(2)}s` } as CSSVars}>
            <circle r={STAR.done.coreRadius} className={styles.doneCore} />
          </g>
        </g>
      </g>

      <circle r={STAR.hitRadius - 2} className={styles.selectRing} />
      {showLabel && (
        <text
          x={0}
          y={STAR.hitRadius + 14}
          textAnchor="middle"
          className={styles.taskLabel}
        >
          {title.length > 26 ? `${title.slice(0, 24)}…` : title}
        </text>
      )}
    </g>
  )
}

export const StarNode = memo(StarNodeBase)
