'use client'

import { useEffect, useRef, type RefObject } from 'react'
import type { ParallaxState } from '@/hooks/useParallax'
import { STARFIELD } from '@/lib/constellation/config'
import { createRng, range } from '@/lib/constellation/random'

interface Star {
  x: number
  y: number
  r: number
  alpha: number
  layer: number
  /** 0 = não pisca. */
  twinkleSpeed: number
  phase: number
}

function generateStars(w: number, h: number): Star[] {
  const rng = createRng(STARFIELD.seed)
  const total = Math.min(
    STARFIELD.maxStars,
    Math.max(STARFIELD.minStars, Math.round((w * h) / STARFIELD.areaPerStar)),
  )
  const stars: Star[] = []
  STARFIELD.layers.forEach((layer, li) => {
    const margin = layer.depth + 4 // folga para o parallax nunca mostrar "borda vazia"
    const count = Math.round(total * layer.share)
    for (let i = 0; i < count; i++) {
      stars.push({
        x: range(rng, -margin, w + margin),
        y: range(rng, -margin, h + margin),
        r: range(rng, layer.radius[0], layer.radius[1]),
        alpha: range(rng, layer.alpha[0], layer.alpha[1]),
        layer: li,
        twinkleSpeed: rng() < layer.twinkleShare ? range(rng, 0.4, 1.2) : 0,
        phase: rng() * Math.PI * 2,
      })
    }
  })
  return stars
}

/**
 * Pontos brancos quase imperceptíveis do cenário, em 3 camadas de profundidade.
 * Canvas 2D (centenas de pontos): parallax pelo ponteiro, deriva lenta e piscar discreto.
 */
export function StarField({ parallax }: { parallax: RefObject<ParallaxState> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let stars: Star[] = []
    let raf = 0
    const start = performance.now()

    const draw = (now: number) => {
      const t = reduced ? 0 : (now - start) / 1000
      const px = reduced ? 0 : parallax.current.x
      const py = reduced ? 0 : parallax.current.y

      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#fff'

      for (const s of stars) {
        const layer = STARFIELD.layers[s.layer]
        const margin = layer.depth + 4
        const spanX = w + margin * 2
        const spanY = h + margin * 2

        // deriva lenta com "wrap" + deslocamento de parallax (câmera vai p/ o lado do mouse)
        let x = ((((s.x + margin + layer.drift * t) % spanX) + spanX) % spanX) - margin
        let y = ((((s.y + margin + layer.drift * 0.4 * t) % spanY) + spanY) % spanY) - margin
        x -= px * layer.depth
        y -= py * layer.depth

        const twinkle = s.twinkleSpeed > 0 ? 0.65 + 0.35 * Math.sin(t * s.twinkleSpeed + s.phase) : 1
        ctx.globalAlpha = s.alpha * twinkle
        ctx.beginPath()
        ctx.arc(x, y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const loop = (now: number) => {
      draw(now)
      raf = requestAnimationFrame(loop)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = rect.width
      h = rect.height
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      stars = generateStars(w, h)
      if (reduced) draw(start)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    if (!reduced) raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [parallax])

  return <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
}
