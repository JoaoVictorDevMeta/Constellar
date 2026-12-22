import { memo } from 'react'
import { CAMERA } from '@/lib/constellation/config'
import type { Size } from '@/lib/constellation/types'

export const SectorGridLayer = memo(function SectorGridLayer({ world }: { world: Size }) {
  const step = CAMERA.sectorSize
  const cols = Math.ceil(world.width / step)
  const rows = Math.ceil(world.height / step)
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

  return (
    <g 
      aria-hidden
      style={{
        opacity: 'var(--grid-opacity)',
        pointerEvents: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}>
      {Array.from({ length: cols + 1 }, (_, i) => (
        <line
          key={`v-${i}`}
          x1={i * step}
          y1={0}
          x2={i * step}
          y2={world.height}
          stroke="var(--grid-color)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          strokeDasharray="6 10"
        />
      ))}
      {Array.from({ length: rows + 1 }, (_, i) => (
        <line
          key={`h-${i}`}
          x1={0}
          y1={i * step}
          x2={world.width}
          y2={i * step}
          stroke="var(--grid-color)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          strokeDasharray="6 10"
        />
      ))}
      {Array.from({ length: cols }, (_, c) =>
        Array.from({ length: rows }, (_, r) => (
          <text
            key={`s-${c}-${r}`}
            x={c * step + 18}
            y={r * step + 34}
            fill="var(--grid-color)"
            fontSize={16}
            style={{ fontFamily: 'var(--mono-font)' }}
          >
            {`${letters[c % letters.length]}-${r + 1}`}
          </text>
        )),
      )}
    </g>
  )
})