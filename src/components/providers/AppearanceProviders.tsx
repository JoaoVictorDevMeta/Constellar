'use client'

import { ThemeProvider } from 'next-themes'
import type { ReactNode } from 'react'
import { FONT_IDS } from '@/lib/constellation/fonts'

const THEME_IDS = ['atual', 'holo', 'aurora']

export function AppearanceProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="data-theme"
      storageKey="constellar-theme"
      defaultTheme="atual"
      themes={THEME_IDS}
      enableSystem={false}
    >
      <ThemeProvider
        attribute="data-font"
        storageKey="constellar-font"
        defaultTheme="normal"
        themes={FONT_IDS}
        enableSystem={false}
      >
        {children}
      </ThemeProvider>
    </ThemeProvider>
  )
}