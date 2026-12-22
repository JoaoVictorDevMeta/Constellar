'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import {
  clampCamera,
  centerCamera,
  ensureVisible,
  fitBounds as fitBoundsMath,
  minZoomFor,
  NO_INSETS,
  viewCenter,
  zoomAt as zoomAtMath,
  type Camera,
  type Insets,
} from '@/lib/constellation/camera'
import { CAMERA } from '@/lib/constellation/config'
import type { Bounds, Point, Size } from '@/lib/constellation/types'

interface UseCameraOptions {
  rootRef: RefObject<HTMLDivElement | null>
  worldRef: RefObject<HTMLDivElement | null>
  svgWorldRef?: RefObject<SVGGElement | null>
  world: Size
  viewport: Size
  insets: Insets
  onSpeedChange?: (speed: number) => void
  onFlightStateChange?: (targetLabel: string | null) => void
}

interface Flight {
  active: boolean
  startTime: number
  duration: number
  fromCenter: Point
  toCenter: Point
  fromZoom: number
  toZoom: number
  midZoom: number
  label: string | null
}

interface Anchor {
  wx: number
  wy: number
  sx: number
  sy: number
}

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

const cameraChanged = (a: Camera, b: Camera) =>
  Math.abs(a.x - b.x) > 0.02 || Math.abs(a.y - b.y) > 0.02 || Math.abs(a.zoom - b.zoom) > 0.0002

export function useCamera({
  rootRef,
  worldRef,
  svgWorldRef,
  world,
  viewport,
  insets,
  onSpeedChange,
  onFlightStateChange,
}: UseCameraOptions) {
  const envRef = useRef({ world, viewport, insets, onSpeedChange, onFlightStateChange })
  useLayoutEffect(() => {
    envRef.current = { world, viewport, insets, onSpeedChange, onFlightStateChange }
  }, [world, viewport, insets, onSpeedChange, onFlightStateChange])

  const initialZoom = minZoomFor(world, viewport, insets)
  const initialCamera = centerCamera({ x: world.width / 2, y: world.height / 2 }, initialZoom, viewport, insets)
  const cameraRef = useRef<Camera>(initialCamera)
  const targetRef = useRef<Camera>(initialCamera)
  const velocityRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 })
  const anchorRef = useRef<Anchor | null>(null)
  const flightRef = useRef<Flight>({
    active: false,
    startTime: 0,
    duration: 0,
    fromCenter: { x: 0, y: 0 },
    toCenter: { x: 0, y: 0 },
    fromZoom: 1,
    toZoom: 1,
    midZoom: 1,
    label: null,
  })
  const speedRef = useRef(0)
  const lastLodRef = useRef('')
  const lastZoomVarRef = useRef(-1)
  const subscribersRef = useRef(new Set<() => void>())
  const rafRef = useRef(0)
  const runningRef = useRef(false)

  const reducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const notifySubscribers = useCallback(() => {
    for (const cb of subscribersRef.current) cb()
  }, [])

  const setSpeed = useCallback((value: number) => {
    speedRef.current = value
    envRef.current.onSpeedChange?.(value)
  }, [])

  const applyDom = useCallback(
    (cam: Camera) => {
      const root = rootRef.current
      const worldEl = worldRef.current
      const svgWorldEl = svgWorldRef?.current
      const tx = (-cam.x * cam.zoom).toFixed(2)
      const ty = (-cam.y * cam.zoom).toFixed(2)
      const z = cam.zoom.toFixed(4)
      if (svgWorldEl) {
        svgWorldEl.setAttribute('transform', `translate(${tx}, ${ty}) scale(${z})`)
      }
      if (worldEl) {
        worldEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${z})`
      }
      if (root) {
        if (Math.abs(cam.zoom - lastZoomVarRef.current) > 0.004) {
          lastZoomVarRef.current = cam.zoom
          root.style.setProperty('--zoom', z)
          const starScale = Math.min(7.5, Math.max(1.05, 1.25 / cam.zoom))
          root.style.setProperty('--star-scale', starScale.toFixed(3))
        }
        const lod =
          cam.zoom < CAMERA.lod.far ? 'far' : cam.zoom < CAMERA.lod.mid ? 'mid' : 'near'
        if (lod !== lastLodRef.current) {
          lastLodRef.current = lod
          root.dataset.zoom = lod
        }
      }
    },
    [rootRef, worldRef, svgWorldRef],
  )

  const stepFrameRef = useRef<(now: number) => void>(() => {})

  const kickLoop = useCallback(() => {
    if (runningRef.current) return
    runningRef.current = true
    rafRef.current = requestAnimationFrame((now) => stepFrameRef.current(now))
  }, [])

  useEffect(() => {
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(1, now - last))
      last = now
      const { world: w, viewport: vp, insets: ins } = envRef.current
      const cur = cameraRef.current
      let next: Camera = cur
      let settled = false

      const flight = flightRef.current
      if (flight.active) {
        const rawT = Math.min(1, (now - flight.startTime) / flight.duration)
        const e = easeInOutCubic(rawT)
        const cx = flight.fromCenter.x + (flight.toCenter.x - flight.fromCenter.x) * e
        const cy = flight.fromCenter.y + (flight.toCenter.y - flight.fromCenter.y) * e
        const lz0 = Math.log(flight.fromZoom)
        const lz1 = Math.log(flight.toZoom)
        const lzMid = Math.log(flight.midZoom)
        const arc = (lzMid - Math.min(lz0, lz1)) * Math.sin(Math.PI * e)
        const z = Math.exp(lz0 + (lz1 - lz0) * e + arc)
        next = clampCamera(centerCamera({ x: cx, y: cy }, z, vp, ins), w, vp, ins)
        if (rawT >= 1) {
          flight.active = false
          targetRef.current = next
          settled = true
          envRef.current.onFlightStateChange?.(null)
        }
      } else {
        const k = 1 - Math.pow(1 - CAMERA.smoothingEase, dt / 16.67)
        const tgt = targetRef.current
        const logZoom = Math.log(cur.zoom) + (Math.log(tgt.zoom) - Math.log(cur.zoom)) * k
        const zoom = Math.min(CAMERA.maxZoom, Math.max(minZoomFor(w, vp, ins), Math.exp(logZoom)))

        if (anchorRef.current) {
          const a = anchorRef.current
          next = clampCamera({ x: a.wx - a.sx / zoom, y: a.wy - a.sy / zoom, zoom }, w, vp, ins)
          if (Math.abs(zoom - tgt.zoom) < 0.001) {
            next = clampCamera({ x: a.wx - a.sx / tgt.zoom, y: a.wy - a.sy / tgt.zoom, zoom: tgt.zoom }, w, vp, ins)
            targetRef.current = next
            anchorRef.current = null
            settled = true
          }
        } else {
          const vel = velocityRef.current
          if (Math.abs(vel.vx) > 0.008 || Math.abs(vel.vy) > 0.008) {
            const decay = Math.pow(CAMERA.inertiaDecay, dt / 16.67)
            next = clampCamera(
              {
                x: cur.x - (vel.vx * dt) / cur.zoom,
                y: cur.y - (vel.vy * dt) / cur.zoom,
                zoom: cur.zoom,
              },
              w,
              vp,
              ins,
            )
            targetRef.current = next
            vel.vx *= decay
            vel.vy *= decay
          } else {
            vel.vx = 0
            vel.vy = 0
            const dx = tgt.x - cur.x
            const dy = tgt.y - cur.y
            const dz = Math.abs(tgt.zoom - cur.zoom)
            if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05 && dz < 0.0002) {
              next = clampCamera(tgt, w, vp, ins)
              targetRef.current = next
              settled = true
            } else {
              next = clampCamera(
                {
                  x: cur.x + dx * k,
                  y: cur.y + dy * k,
                  zoom,
                },
                w,
                vp,
                ins,
              )
            }
          }
        }
      }

      const screenSpeed =
        (Math.hypot(next.x - cur.x, next.y - cur.y) * next.zoom) / (dt / 16.67)
      setSpeed(settled ? 0 : screenSpeed)

      const changed = cameraChanged(next, cur)
      cameraRef.current = next
      if (changed || settled) {
        applyDom(next)
        notifySubscribers()
      }

      if (settled) {
        runningRef.current = false
        rafRef.current = 0
        return
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    stepFrameRef.current = (now: number) => {
      last = now - 16.67
      tick(now)
    }

    return () => {
      runningRef.current = false
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [applyDom, notifySubscribers, setSpeed])

  useEffect(() => {
    if (viewport.width <= 0 || viewport.height <= 0) return
    if (flightRef.current.active) return
    const clamped = clampCamera(cameraRef.current, world, viewport, insets)
    targetRef.current = clampCamera(targetRef.current, world, viewport, insets)
    if (cameraChanged(clamped, cameraRef.current)) {
      cameraRef.current = clamped
      applyDom(clamped)
      notifySubscribers()
    } else {
      applyDom(cameraRef.current)
    }
  }, [world, viewport, insets, applyDom, notifySubscribers])

  const cancelMotion = useCallback(() => {
    flightRef.current.active = false
    anchorRef.current = null
    velocityRef.current = { vx: 0, vy: 0 }
    setSpeed(0)
    envRef.current.onFlightStateChange?.(null)
  }, [setSpeed])

  const flyTo = useCallback(
    (point: Point, opts: { zoom?: number; instant?: boolean; label?: string | null } = {}) => {
      const { world: w, viewport: vp, insets: ins } = envRef.current
      if (vp.width <= 0 || vp.height <= 0) return
      const cur = cameraRef.current
      const destZoom = opts.zoom ?? Math.max(cur.zoom, CAMERA.focusZoom)
      const dest = clampCamera(centerCamera(point, destZoom, vp, ins), w, vp, ins)

      if (opts.instant || reducedMotion()) {
        cancelMotion()
        cameraRef.current = dest
        targetRef.current = dest
        applyDom(dest)
        notifySubscribers()
        return
      }

      const fromCenter = viewCenter(cur, vp, ins)
      const toCenter = viewCenter(dest, vp, ins)
      const distScreen = Math.hypot(toCenter.x - fromCenter.x, toCenter.y - fromCenter.y) * cur.zoom
      const duration = Math.min(1800, Math.max(650, 550 + 0.35 * distScreen))
      const zMin = minZoomFor(w, vp, ins)
      const arcDip =
        distScreen > 480
          ? Math.max(zMin, Math.min(cur.zoom, dest.zoom) * 0.65)
          : Math.min(cur.zoom, dest.zoom)

      anchorRef.current = null
      velocityRef.current = { vx: 0, vy: 0 }
      targetRef.current = dest
      flightRef.current = {
        active: true,
        startTime: performance.now(),
        duration,
        fromCenter,
        toCenter,
        fromZoom: cur.zoom,
        toZoom: dest.zoom,
        midZoom: arcDip,
        label: opts.label ?? null,
      }
      envRef.current.onFlightStateChange?.(opts.label ?? null)
      kickLoop()
    },
    [applyDom, cancelMotion, kickLoop, notifySubscribers],
  )

  const fitBounds = useCallback(
    (
      bounds: Bounds,
      opts: { padding?: number; maxZoom?: number; instant?: boolean; label?: string | null } = {},
    ) => {
      const { world: w, viewport: vp, insets: ins } = envRef.current
      if (vp.width <= 0 || vp.height <= 0) return
      const dest = clampCamera(fitBoundsMath(bounds, vp, ins, opts), w, vp, ins)
      const center = { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 }
      flyTo(center, { zoom: dest.zoom, instant: opts.instant, label: opts.label })
    },
    [flyTo],
  )

  const fitAll = useCallback(
    (instant = false) => {
      const { world: w, viewport: vp, insets: ins } = envRef.current
      if (vp.width <= 0 || vp.height <= 0) return
      const z = minZoomFor(w, vp, ins)
      const dest = clampCamera(centerCamera({ x: w.width / 2, y: w.height / 2 }, z, vp, ins), w, vp, ins)
      flyTo({ x: w.width / 2, y: w.height / 2 }, { zoom: dest.zoom, instant, label: 'Visão geral' })
    },
    [flyTo],
  )

  const ensureVisiblePoint = useCallback(
    (point: Point, margin = CAMERA.ensureMargin) => {
      const { world: w, viewport: vp, insets: ins } = envRef.current
      if (vp.width <= 0 || vp.height <= 0) return
      cancelMotion()
      const next = clampCamera(ensureVisible(cameraRef.current, point, vp, ins, margin), w, vp, ins)
      targetRef.current = next
      if (reducedMotion()) {
        cameraRef.current = next
        applyDom(next)
        notifySubscribers()
      } else {
        kickLoop()
      }
    },
    [applyDom, cancelMotion, kickLoop, notifySubscribers],
  )

  const panBy = useCallback(
    (dxScreen: number, dyScreen: number) => {
      cancelMotion()
      const { world: w, viewport: vp, insets: ins } = envRef.current
      const cur = cameraRef.current
      const next = clampCamera(
        { x: cur.x - dxScreen / cur.zoom, y: cur.y - dyScreen / cur.zoom, zoom: cur.zoom },
        w,
        vp,
        ins,
      )
      cameraRef.current = next
      targetRef.current = next
      applyDom(next)
      notifySubscribers()
    },
    [applyDom, cancelMotion, notifySubscribers],
  )

  const zoomBy = useCallback(
    (factor: number) => {
      const { world: w, viewport: vp, insets: ins } = envRef.current
      if (vp.width <= 0 || vp.height <= 0) return
      flightRef.current.active = false
      velocityRef.current = { vx: 0, vy: 0 }
      envRef.current.onFlightStateChange?.(null)

      const cur = cameraRef.current
      const baseZoom = anchorRef.current ? targetRef.current.zoom : cur.zoom
      const cx = (ins.left + (vp.width - ins.right)) / 2
      const cy = (ins.top + (vp.height - ins.bottom)) / 2
      const nextZoom = Math.min(CAMERA.maxZoom, Math.max(minZoomFor(w, vp, ins), baseZoom * factor))
      const anchored = zoomAtMath(cur, nextZoom, { x: cx, y: cy })
      const clamped = clampCamera(anchored, w, vp, ins)
      targetRef.current = clamped
      anchorRef.current = {
        wx: cur.x + cx / cur.zoom,
        wy: cur.y + cy / cur.zoom,
        sx: cx,
        sy: cy,
      }
      if (reducedMotion()) {
        cameraRef.current = clamped
        anchorRef.current = null
        applyDom(clamped)
        notifySubscribers()
      } else {
        kickLoop()
      }
    },
    [applyDom, kickLoop, notifySubscribers],
  )

  const getCamera = useCallback(() => cameraRef.current, [])
  const getCenter = useCallback(() => {
    const { viewport: vp, insets: ins } = envRef.current
    return viewCenter(cameraRef.current, vp, ins)
  }, [])

  const subscribe = useCallback((cb: () => void) => {
    subscribersRef.current.add(cb)
    return () => {
      subscribersRef.current.delete(cb)
    }
  }, [])

  const getZoomPercent = useCallback(() => Math.round(cameraRef.current.zoom * 100), [])

  // Entradas nativas (wheel, pointer, pinch, capture click suppression)
  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    let suppressClickUntil = 0
    const onCaptureClick = (e: MouseEvent) => {
      if (performance.now() < suppressClickUntil) {
        e.stopPropagation()
        e.preventDefault()
        suppressClickUntil = 0
      }
    }
    root.addEventListener('click', onCaptureClick, true)

    let domFlushRaf = 0
    const scheduleDomFlush = () => {
      if (domFlushRaf) return
      domFlushRaf = requestAnimationFrame(() => {
        domFlushRaf = 0
        applyDom(cameraRef.current)
        notifySubscribers()
      })
    }

    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement | null)?.closest('aside, [role="dialog"], form, [data-camera-ignore]')) return
      e.preventDefault()

      const { world: w, viewport: vp, insets: ins } = envRef.current
      if (vp.width <= 0 || vp.height <= 0) return

      const mult = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vp.height : 1
      const rawDy = e.deltaY * mult
      const rawDx = e.deltaX * mult
      const dy = Math.max(-240, Math.min(240, rawDy))
      const dx = Math.max(-240, Math.min(240, rawDx))

      if (e.shiftKey) {
        panBy(-dy, -dx)
        return
      }

      if (Math.abs(dy) < 0.01) {
        if (Math.abs(dx) >= 0.5) panBy(-dx, 0)
        return
      }

      flightRef.current.active = false
      velocityRef.current = { vx: 0, vy: 0 }
      envRef.current.onFlightStateChange?.(null)

      const rect = root.getBoundingClientRect()
      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top
      const sens = e.ctrlKey ? CAMERA.pinchWheelSensitivity : CAMERA.wheelSensitivity
      const factor = Math.exp(-dy * sens)

      const cur = cameraRef.current
      const baseZoom = anchorRef.current ? targetRef.current.zoom : cur.zoom
      const nextZoom = Math.min(CAMERA.maxZoom, Math.max(minZoomFor(w, vp, ins), baseZoom * factor))
      const anchored = zoomAtMath(cur, nextZoom, { x: sx, y: sy })
      targetRef.current = clampCamera(anchored, w, vp, ins)
      anchorRef.current = {
        wx: cur.x + sx / cur.zoom,
        wy: cur.y + sy / cur.zoom,
        sx,
        sy,
      }
      kickLoop()
    }
    root.addEventListener('wheel', onWheel, { passive: false })

    const pointers = new Map<number, { x: number; y: number; time: number }>()
    let activePointerId: number | null = null
    let dragActive = false
    let dragStart = { x: 0, y: 0 }
    let lastDrag = { x: 0, y: 0 }
    let lastMove = { x: 0, y: 0, time: 0 }
    let pinch: { startDist: number; startZoom: number; wx: number; wy: number } | null = null

    const clearDragState = (keepVelocity = false) => {
      if (dragActive) {
        dragActive = false
        delete root.dataset.dragging
      }
      activePointerId = null
      if (!keepVelocity) {
        velocityRef.current = { vx: 0, vy: 0 }
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      if ((e.target as HTMLElement | null)?.closest('aside, [role="dialog"], button, [data-camera-ignore]')) return
      suppressClickUntil = 0
      const now = performance.now()
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, time: now })

      if (pointers.size === 2) {
        const pts = [...pointers.values()]
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
        const rect = root.getBoundingClientRect()
        const midX = (pts[0].x + pts[1].x) / 2 - rect.left
        const midY = (pts[0].y + pts[1].y) / 2 - rect.top
        const cur = cameraRef.current
        pinch = {
          startDist: Math.max(1, dist),
          startZoom: cur.zoom,
          wx: cur.x + midX / cur.zoom,
          wy: cur.y + midY / cur.zoom,
        }
        clearDragState(false)
        cancelMotion()
        return
      }

      if (pointers.size === 1) {
        activePointerId = e.pointerId
        dragStart = { x: e.clientX, y: e.clientY }
        lastDrag = { x: e.clientX, y: e.clientY }
        lastMove = { x: e.clientX, y: e.clientY, time: now }
        dragActive = false
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return
      const now = performance.now()
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, time: now })

      if (pointers.size === 2 && pinch) {
        const pts = [...pointers.values()]
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
        const rect = root.getBoundingClientRect()
        const midX = (pts[0].x + pts[1].x) / 2 - rect.left
        const midY = (pts[0].y + pts[1].y) / 2 - rect.top
        const { world: w, viewport: vp, insets: ins } = envRef.current
        const zoom = Math.min(
          CAMERA.maxZoom,
          Math.max(minZoomFor(w, vp, ins), pinch.startZoom * (dist / pinch.startDist)),
        )
        const next = clampCamera({ x: pinch.wx - midX / zoom, y: pinch.wy - midY / zoom, zoom }, w, vp, ins)
        cameraRef.current = next
        targetRef.current = next
        scheduleDomFlush()
        return
      }

      if (e.pointerId !== activePointerId) return

      if (!dragActive) {
        const dx = e.clientX - dragStart.x
        const dy = e.clientY - dragStart.y
        if (Math.hypot(dx, dy) < CAMERA.dragThreshold) return
        dragActive = true
        cancelMotion()
        try {
          root.setPointerCapture(e.pointerId)
        } catch {
          /* ignore if pointer already ended */
        }
        root.dataset.dragging = 'true'
        lastDrag = { x: e.clientX, y: e.clientY }
        lastMove = { x: e.clientX, y: e.clientY, time: now }
        return
      }

      const stepX = e.clientX - lastDrag.x
      const stepY = e.clientY - lastDrag.y
      if (stepX === 0 && stepY === 0) return
      lastDrag = { x: e.clientX, y: e.clientY }

      const { world: w, viewport: vp, insets: ins } = envRef.current
      const cur = cameraRef.current
      const next = clampCamera(
        {
          x: cur.x - stepX / cur.zoom,
          y: cur.y - stepY / cur.zoom,
          zoom: cur.zoom,
        },
        w,
        vp,
        ins,
      )

      const dt = Math.max(4, Math.min(64, now - lastMove.time))
      const instVx = Math.max(-3.5, Math.min(3.5, (e.clientX - lastMove.x) / dt))
      const instVy = Math.max(-3.5, Math.min(3.5, (e.clientY - lastMove.y) / dt))
      velocityRef.current = {
        vx: velocityRef.current.vx * 0.45 + instVx * 0.55,
        vy: velocityRef.current.vy * 0.45 + instVy * 0.55,
      }
      lastMove = { x: e.clientX, y: e.clientY, time: now }
      cameraRef.current = next
      targetRef.current = next
      scheduleDomFlush()
    }

    const onPointerEnd = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      if (pointers.size < 2) pinch = null
      if (root.hasPointerCapture(e.pointerId)) {
        try {
          root.releasePointerCapture(e.pointerId)
        } catch {
          /* ignore */
        }
      }
      if (e.pointerId !== activePointerId) return

      const wasDragging = dragActive
      const isCancel = e.type === 'pointercancel' || e.type === 'lostpointercapture'
      const recentMove = performance.now() - lastMove.time < 80
      clearDragState(!isCancel && recentMove)

      if (wasDragging) {
        if (!isCancel) {
          suppressClickUntil = performance.now() + 100
        }
        applyDom(cameraRef.current)
        notifySubscribers()
        if (
          !isCancel &&
          recentMove &&
          (Math.abs(velocityRef.current.vx) > 0.02 || Math.abs(velocityRef.current.vy) > 0.02)
        ) {
          kickLoop()
        } else {
          velocityRef.current = { vx: 0, vy: 0 }
        }
      }
    }

    const onWindowBlur = () => {
      pointers.clear()
      pinch = null
      clearDragState(false)
    }

    root.addEventListener('pointerdown', onPointerDown)
    root.addEventListener('pointermove', onPointerMove)
    root.addEventListener('pointerup', onPointerEnd)
    root.addEventListener('pointercancel', onPointerEnd)
    root.addEventListener('lostpointercapture', onPointerEnd)
    window.addEventListener('blur', onWindowBlur)

    return () => {
      if (domFlushRaf) cancelAnimationFrame(domFlushRaf)
      root.removeEventListener('click', onCaptureClick, true)
      root.removeEventListener('wheel', onWheel)
      root.removeEventListener('pointerdown', onPointerDown)
      root.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('pointerup', onPointerEnd)
      root.removeEventListener('pointercancel', onPointerEnd)
      root.removeEventListener('lostpointercapture', onPointerEnd)
      window.removeEventListener('blur', onWindowBlur)
    }
  }, [rootRef, applyDom, cancelMotion, kickLoop, notifySubscribers, panBy])

  return useMemo(
    () => ({
      cameraRef,
      speedRef,
      flyTo,
      fitBounds,
      fitAll,
      ensureVisible: ensureVisiblePoint,
      panBy,
      zoomBy,
      getCamera,
      getCenter,
      subscribe,
      getZoomPercent,
    }),
    [flyTo, fitBounds, fitAll, ensureVisiblePoint, panBy, zoomBy, getCamera, getCenter, subscribe, getZoomPercent],
  )
}

export { NO_INSETS }
export type { Camera, Insets }
