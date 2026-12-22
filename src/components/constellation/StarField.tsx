'use client'

import { useEffect, useRef, type RefObject } from 'react'
import type { ParallaxState } from '@/hooks/useParallax'
import { CAMERA, STARFIELD } from '@/lib/constellation/config'
import { createRng, range } from '@/lib/constellation/random'

interface Star {
  x: number
  y: number
  r: number
  alpha: number
  layer: number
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
    const margin = layer.depth + 4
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

function parseColor(raw: string): [number, number, number] {
  const trimmed = raw.trim()
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1)
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex
    const n = Number.parseInt(full, 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  const nums = trimmed.match(/\d+/g)
  if (nums && nums.length >= 3) return [Number(nums[0]), Number(nums[1]), Number(nums[2])]
  return [255, 255, 255]
}

export function StarField({
  parallax,
  speedRef,
  warpEnabled,
}: {
  parallax: RefObject<ParallaxState>
  speedRef?: RefObject<number>
  warpEnabled?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const warpRef = useRef(warpEnabled ?? true)

  useEffect(() => {
    warpRef.current = warpEnabled ?? true
  }, [warpEnabled])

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

    let currentRgb = parseColor(getComputedStyle(document.documentElement).getPropertyValue('--starfield-tint'))
    let targetRgb = currentRgb
    let colorLerpStart = 0
    let prevRgb = currentRgb

    const readThemeTint = () => {
      prevRgb = currentRgb
      targetRgb = parseColor(getComputedStyle(document.documentElement).getPropertyValue('--starfield-tint'))
      colorLerpStart = performance.now()
    }

    const observerTheme = new MutationObserver(readThemeTint)
    observerTheme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    const draw = (now: number) => {
      const t = reduced ? 0 : (now - start) / 1000
      const px = reduced ? 0 : parallax.current.x
      const py = reduced ? 0 : parallax.current.y
      const speed = reduced || !warpRef.current ? 0 : (speedRef?.current ?? 0)

      const lerpT = Math.min(1, (now - colorLerpStart) / 600)
      currentRgb = [
        prevRgb[0] + (targetRgb[0] - prevRgb[0]) * lerpT,
        prevRgb[1] + (targetRgb[1] - prevRgb[1]) * lerpT,
        prevRgb[2] + (targetRgb[2] - prevRgb[2]) * lerpT,
      ]
      const rgbStr = `rgb(${Math.round(currentRgb[0])}, ${Math.round(currentRgb[1])}, ${Math.round(currentRgb[2])})`

      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = rgbStr
      ctx.fillStyle = rgbStr

      const doWarp = speed > CAMERA.warpSpeedThreshold

      for (const s of stars) {
        const layer = STARFIELD.layers[s.layer]
        const margin = layer.depth + 4
        const spanX = w + margin * 2
        const spanY = h + margin * 2

        let x = ((((s.x + margin + layer.drift * t) % spanX) + spanX) % spanX) - margin
        let y = ((((s.y + margin + layer.drift * 0.4 * t) % spanY) + spanY) % spanY) - margin
        x -= px * layer.depth
        y -= py * layer.depth

        const twinkle = s.twinkleSpeed > 0 ? 0.65 + 0.35 * Math.sin(t * s.twinkleSpeed + s.phase) : 1
        ctx.globalAlpha = s.alpha * twinkle

        if (doWarp) {
          const streak = Math.min(40, speed * layer.cameraFactor * 0.65)
          ctx.lineWidth = Math.max(0.6, s.r * 1.1)
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x - px * streak, y - py * streak - streak * 0.25)
          ctx.stroke()
        } else {
          ctx.beginPath()
          ctx.arc(x, y, s.r, 0, Math.PI * 2)
          ctx.fill()
        }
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

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    if (!reduced) raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      observerTheme.disconnect()
    }
  }, [parallax, speedRef])

  return <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
}