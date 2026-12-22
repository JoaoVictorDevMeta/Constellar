'use client'

import { useEffect, useState, type RefObject } from 'react'
import { viewCenter, type Camera, type Insets } from '@/lib/constellation/camera'
import { CAMERA } from '@/lib/constellation/config'
import type { Size } from '@/lib/constellation/types'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export function SectorHud({
  viewport,
  insets,
  cameraRef,
  subscribeCamera,
  flightLabel,
}: {
  viewport: Size
  insets: Insets
  cameraRef: RefObject<Camera>
  subscribeCamera: (cb: () => void) => () => void
  flightLabel: string | null
}) {
  const [cam, setCam] = useState<Camera>({ x: 0, y: 0, zoom: CAMERA.minZoom })

  useEffect(() => {
    setCam(cameraRef.current)
    let last = 0
    return subscribeCamera(() => {
      const now = performance.now()
      if (now - last > 60) {
        last = now
        setCam(cameraRef.current)
      }
    })
  }, [cameraRef, subscribeCamera])

  const center =
    viewport.width > 0 && viewport.height > 0
      ? viewCenter(cam, viewport, insets)
      : { x: 0, y: 0 }
  const col = Math.max(0, Math.floor(center.x / CAMERA.sectorSize))
  const row = Math.max(0, Math.floor(center.y / CAMERA.sectorSize))
  const sectorCode = `${LETTERS[col % LETTERS.length]}-${row + 1}`
  const zoomFmt = `${cam.zoom.toFixed(2).replace('.', ',')}×`

  return (
    <div
      aria-live="polite"
      className="glass pointer-events-none fixed top-6 left-1/2 z-20 hidden w-fit -translate-x-1/2 select-none whitespace-nowrap rounded-full px-4 py-1.5 text-[11px] tracking-[0.2em] text-sky-100/90 md:block"
      style={{ fontFamily: 'var(--mono-font)', userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      {flightLabel ? `Rumo a: ${flightLabel}` : `SETOR ${sectorCode} · ${zoomFmt}`}
    </div>
  )
}
