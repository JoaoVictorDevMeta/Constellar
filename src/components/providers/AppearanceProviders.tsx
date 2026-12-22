'use client'

import { useEffect, type ReactNode } from 'react'
import { ThemeProvider } from 'next-themes'
import { fontStore } from '@/lib/constellation/fontStore'

const THEME_IDS = ['atual', 'holo', 'aurora']

export function AppearanceProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    fontStore.syncFromStorage()
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'constellar-font') fontStore.syncFromStorage()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return (
    <ThemeProvider
      attribute="data-theme"
      storageKey="constellar-theme"
      defaultTheme="atual"
      themes={THEME_IDS}
      enableSystem={false}
    >
      {children}
    </ThemeProvider>
  )
}