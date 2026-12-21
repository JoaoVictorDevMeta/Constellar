'use client'

import { useEffect, useMemo } from 'react'
import { layoutConstellations } from '@/lib/constellation/layout'
import { positionStore } from '@/lib/constellation/positionStore'
import type { Constellation, Point } from '@/lib/constellation/types'

/**
 * Posições normalizadas (0..1) de cada task.
 * Calculado de forma pura a partir das posições já guardadas; o que é novo é sorteado e
 * gravado no store (efeito) para continuar no mesmo lugar nas próximas renderizações.
 */
export function useSkyLayout(
  constellations: Constellation[],
  width: number,
  height: number,
): Record<string, Point> {
  const positions = useMemo(
    () =>
      width > 0 && height > 0
        ? layoutConstellations(constellations, { width, height }, positionStore.snapshot())
        : {},
    [constellations, width, height],
  )

  useEffect(() => {
    if (width > 0 && height > 0) positionStore.commit(positions)
  }, [positions, width, height])

  return positions
}
