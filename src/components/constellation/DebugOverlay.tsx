'use client'

import type { Camera, Insets } from '@/lib/constellation/camera'
import { viewCenter } from '@/lib/constellation/camera'
import type { Bounds, Size } from '@/lib/constellation/types'

export function DebugOverlay({
  camera,
  viewport,
  insets,
  selectedConstellationId,
  boxes,
}: {
  camera: Camera
  viewport: Size
  insets: Insets
  selectedConstellationId: string | null
  boxes: { id: string; bounds: Bounds }[]
}) {
  const center = viewCenter(camera, viewport, insets)
  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      <div className="fixed left-1/2 top-16 -translate-x-1/2 rounded bg-black/85 px-3 py-1.5 font-mono text-[11px] text-emerald-300">
        cam({camera.x.toFixed(0)}, {camera.y.toFixed(0)}, z={camera.zoom.toFixed(2)}) · sel={selectedConstellationId ?? 'none'} · center({center.x.toFixed(0)}, {center.y.toFixed(0)})
      </div>
      <div
        className="fixed border border-dashed border-emerald-400/50"
        style={{
          left: insets.left,
          top: insets.top,
          right: insets.right,
          bottom: insets.bottom,
        }}
      />
      <span className="sr-only">{boxes.length} constelações</span>
    </div>
  )
}