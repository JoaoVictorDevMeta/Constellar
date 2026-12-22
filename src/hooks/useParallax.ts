'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { PARALLAX } from '@/lib/constellation/config'

export interface ParallaxState {
  /** -1..1, já suavizado. Mouse à direita → x positivo. */
  x: number
  y: number
}

/**
 * Parallax por ponteiro com suavização. Sem movimento por alguns segundos (ou em telas de toque),
 * o céu balança sozinho bem de leve.
 *
 * - Escreve `--par-x` / `--par-y` (-1..1) no elemento `target` → usado pelos blurs via CSS.
 * - Devolve um ref com os mesmos valores → lido pelo canvas do StarField a cada frame.
 * - Respeita `prefers-reduced-motion` (fica parado em 0).
 */
export function useParallax(target: RefObject<HTMLElement | null>): RefObject<ParallaxState> {
  const state = useRef<ParallaxState>({ x: 0, y: 0 })

  useEffect(() => {
    const el = target.current
    if (!el) return
    el.style.setProperty('--par-x', '0')
    el.style.setProperty('--par-y', '0')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let winW = window.innerWidth || 1
    let winH = window.innerHeight || 1
    const onResize = () => {
      winW = window.innerWidth || 1
      winH = window.innerHeight || 1
    }
    window.addEventListener('resize', onResize, { passive: true })

    const pointer = { x: 0, y: 0, lastMove: Number.NEGATIVE_INFINITY }
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / winW) * 2 - 1
      pointer.y = (e.clientY / winH) * 2 - 1
      pointer.lastMove = performance.now()
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    let raf = 0
    let last = performance.now()
    let lastSentX = 0
    let lastSentY = 0
    const tick = (now: number) => {
      const dt = Math.min(64, now - last)
      last = now
      const idle = now - pointer.lastMove > PARALLAX.idleAfterMs
      const tx = idle ? Math.sin(now / 9000) * PARALLAX.idleAmplitude : pointer.x
      const ty = idle ? Math.cos(now / 11000) * PARALLAX.idleAmplitude : pointer.y

      // suavização independente de FPS
      const k = 1 - Math.pow(1 - PARALLAX.smoothing, dt / 16.67)
      state.current.x += (tx - state.current.x) * k
      state.current.y += (ty - state.current.y) * k

      if (
        Math.abs(state.current.x - lastSentX) > 0.0015 ||
        Math.abs(state.current.y - lastSentY) > 0.0015
      ) {
        lastSentX = state.current.x
        lastSentY = state.current.y
        el.style.setProperty('--par-x', lastSentX.toFixed(4))
        el.style.setProperty('--par-y', lastSentY.toFixed(4))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', onResize)
    }
  }, [target])

  return state
}
