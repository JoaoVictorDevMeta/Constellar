'use client'

import { useRef, type ReactNode, type RefObject } from 'react'
import { useParallax } from '@/hooks/useParallax'
import { SkyBackdrop } from './SkyBackdrop'
import { StarField } from './StarField'

interface Props {
  children?: ReactNode
  speedRef?: RefObject<number>
  warpEnabled?: boolean
}

export function SkyScene({ children, speedRef, warpEnabled = true }: Props) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const parallax = useParallax(backdropRef)

  return (
    <>
      {/* Camada 0 (z-0): estrelas de fundo e parallax, totalmente isolada de interação */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div ref={backdropRef} className="pointer-events-none absolute inset-0">
          <SkyBackdrop />
        </div>
        <div className="pointer-events-none absolute inset-0">
          <StarField parallax={parallax} speedRef={speedRef} warpEnabled={warpEnabled} />
        </div>
      </div>
      {children}
    </>
  )
}
