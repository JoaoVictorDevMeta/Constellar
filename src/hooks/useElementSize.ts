'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

/** Mede um elemento (px) e atualiza quando ele redimensiona. Começa em 0×0 (SSR-safe). */
export function useElementSize<T extends HTMLElement>(externalRef?: RefObject<T | null>) {
  const internalRef = useRef<T>(null)
  const ref = externalRef ?? internalRef
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const update = (width: number, height: number) => {
      const w = Math.round(width)
      const h = Math.round(height)
      setSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }))
    }

    const rect = el.getBoundingClientRect()
    if (rect.width > 0 || rect.height > 0) {
      update(rect.width, rect.height)
    }

    const observer = new ResizeObserver(([entry]) => {
      update(entry.contentRect.width, entry.contentRect.height)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])

  return [ref, size] as const
}
