'use client'

import { useRef, type ReactNode } from 'react'
import { useParallax } from '@/hooks/useParallax'
import { SkyBackdrop } from './SkyBackdrop'
import { StarField } from './StarField'

interface Props {
  /** Camadas por cima do céu (constelações, HUD...). */
  children?: ReactNode
  /** Clique no céu vazio (ex.: limpar seleção). */
  onBackgroundClick?: () => void
}

/**
 * O "palco": fundo preto/azul + estrelas do cenário + parallax compartilhado.
 * Ordem das camadas (de trás pra frente): SkyBackdrop → StarField → children.
 */
export function SkyScene({ children, onBackgroundClick }: Props) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const parallax = useParallax(backdropRef)

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onBackgroundClick?.()
      }}
    >
      {/* as variáveis --par-x/--par-y só afetam os blurs (evita recalcular estilo do SVG todo) */}
      <div ref={backdropRef} className="pointer-events-none absolute inset-0">
        <SkyBackdrop />
      </div>
      <div className="pointer-events-none absolute inset-0">
        <StarField parallax={parallax} />
      </div>
      {children}
    </div>
  )
}
