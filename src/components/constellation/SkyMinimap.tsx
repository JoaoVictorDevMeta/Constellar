'use client'

import { useEffect, useState, type RefObject } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { Camera } from '@/lib/constellation/camera'
import { CAMERA } from '@/lib/constellation/config'
import type { Point, Size } from '@/lib/constellation/types'

interface MinimapDot {
  id: string
  category: string
  x: number
  y: number
}

const KIND_COLOR: Record<string, string> = {
  ACADEMIC: '#7dd3fc',
  WORK: '#fbbf24',
  PERSONAL: '#a7f3d0',
}

export function SkyMinimap({
  world,
  viewport,
  hasRightPanel = false,
  dots,
  selectedConstellationId,
  cameraRef,
  subscribeCamera,
  onFlyTo,
}: {
  world: Size
  viewport: Size
  hasRightPanel?: boolean
  dots: MinimapDot[]
  selectedConstellationId: string | null
  cameraRef: RefObject<Camera>
  subscribeCamera: (cb: () => void) => () => void
  onFlyTo: (point: Point) => void
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [cam, setCam] = useState<Camera>({ x: 0, y: 0, zoom: CAMERA.minZoom })

  useEffect(() => {
    setCam(cameraRef.current)
    let last = 0
    return subscribeCamera(() => {
      const now = performance.now()
      if (now - last > 50) {
        last = now
        setCam(cameraRef.current)
      }
    })
  }, [cameraRef, subscribeCamera])

  const viewW = viewport.width > 0 ? viewport.width / Math.max(0.05, cam.zoom) : 0
  const viewH = viewport.height > 0 ? viewport.height / Math.max(0.05, cam.zoom) : 0

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width
    const ny = (e.clientY - rect.top) / rect.height
    onFlyTo({ x: nx * world.width, y: ny * world.height })
  }

  return (
    <div
      data-camera-ignore
      className={`glass pointer-events-auto fixed bottom-20 z-20 hidden w-[180px] rounded-xl p-2 transition-[right] duration-300 ease-out lg:block ${
        hasRightPanel ? 'right-[392px]' : 'right-5'
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-slate-300">
        <span>Radar</span>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expandir radar' : 'Recolher radar'}
          className="rounded p-0.5 text-slate-300 hover:bg-white/10"
        >
          {collapsed ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
        </button>
      </div>
      {!collapsed && (
        <svg
          viewBox={`0 0 ${world.width} ${world.height}`}
          className="h-[112px] w-full cursor-pointer rounded-lg bg-black/40"
          onClick={handleClick}
        >
          {dots.map((d) => {
            const active = d.id === selectedConstellationId
            return (
              <circle
                key={d.id}
                cx={d.x}
                cy={d.y}
                r={active ? 140 : 75}
                fill={active ? 'var(--accent-sky)' : (KIND_COLOR[d.category] ?? '#e2e8f0')}
                opacity={active ? 1 : 0.78}
              />
            )
          })}
          {viewW > 0 && viewH > 0 && (
            <rect
              x={cam.x}
              y={cam.y}
              width={viewW}
              height={viewH}
              fill="none"
              stroke="var(--accent-sky)"
              strokeWidth={Math.max(40, world.width * 0.012)}
            />
          )}
        </svg>
      )}
    </div>
  )
}
