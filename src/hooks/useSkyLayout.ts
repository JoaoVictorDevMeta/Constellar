'use client'

import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { computeWorldSize, layoutConstellations } from '@/lib/constellation/layout'
import { positionStore } from '@/lib/constellation/positionStore'
import type { Constellation, Point, Size } from '@/lib/constellation/types'

export function useSkyLayout(
  constellations: Constellation[],
  revision = 0,
  hint?: Point,
): { positions: Record<string, Point>; world: Size } {
  const world = useMemo(() => computeWorldSize(constellations), [constellations])
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )

  const positions = useMemo(() => {
    const knownIds = new Set(constellations.flatMap((c) => c.taskIds))
    const stored = hydrated ? positionStore.snapshot() : {}
    const fixed = Object.fromEntries(
      Object.entries(stored).filter(([id, point]) =>
        knownIds.has(id) &&
        Number.isFinite(point.x) &&
        Number.isFinite(point.y),
      ),
    )
    return layoutConstellations(constellations, world, fixed, {}, hint)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [constellations, world.width, world.height, revision, hydrated])

  useEffect(() => {
    if (!hydrated) return
    positionStore.commit(positions)
  }, [positions, hydrated])

  return { positions, world }
}