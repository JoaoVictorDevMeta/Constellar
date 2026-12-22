'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, X } from 'lucide-react'
import { useTheme } from 'next-themes'
import { FONT_PRESETS } from '@/lib/constellation/fonts'
import { preferencesStore, type SkyPreferences } from '@/lib/constellation/preferencesStore'
import type { FontPresetId, ThemeId } from '@/lib/constellation/types'

const THEME_CARDS: { id: ThemeId; name: string; gradient: string; dots: [string, string, string] }[] = [
  {
    id: 'atual',
    name: 'Atual',
    gradient: 'linear-gradient(135deg, #000105, #142864)',
    dots: ['#fff4d1', '#7dd3fc', '#c4e0ff'],
  },
  {
    id: 'holo',
    name: 'Holográfico',
    gradient: 'linear-gradient(135deg, #02040d, #1c0f38, #053b3b)',
    dots: ['#5ffbf1', '#ff7ad9', '#b9fff0'],
  },
  {
    id: 'aurora',
    name: 'Aurora',
    gradient: 'linear-gradient(135deg, #01070a, #064e3b, #1e1b4b)',
    dots: ['#5eead4', '#86efac', '#a7f3d0'],
  },
]

const TOGGLE_ITEMS: { key: keyof SkyPreferences; label: string }[] = [
  { key: 'warp', label: 'Rastro de estrelas ao viajar (warp)' },
  { key: 'minimap', label: 'Minimapa' },
  { key: 'sectorGrid', label: 'Grade de setores' },
  { key: 'taskLabels', label: 'Nomes das tasks no céu' },
]

function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}

export function AppearancePanel({
  open,
  onClose,
  returnFocusRef,
}: {
  open: boolean
  onClose: () => void
  returnFocusRef: React.RefObject<HTMLButtonElement | null>
}) {
  const mounted = useMounted()
  const dialogRef = useRef<HTMLDivElement>(null)
  const prefs = useSyncExternalStore(
    preferencesStore.subscribe,
    preferencesStore.getSnapshot,
    preferencesStore.getSnapshot,
  )

  const themeCtx = useTheme()
  const fontCtx = useTheme()

  const activeTheme = mounted ? (themeCtx.theme as ThemeId) || 'atual' : 'atual'
  const activeFont = mounted ? (fontCtx.theme as FontPresetId) || 'normal' : 'normal'

  useEffect(() => {
    if (!open) return
    dialogRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        returnFocusRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, returnFocusRef])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Aparência"
          tabIndex={-1}
          initial={{ opacity: 0, scale: 0.96, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -6 }}
          transition={{ duration: 0.16 }}
          className="glass pointer-events-auto fixed right-5 top-22 z-40 max-h-[80dvh] w-[min(92vw,390px)] overflow-y-auto rounded-2xl p-4"
        >
          <div className="flex items-center justify-between pb-3">
            <h2 className="font-display text-base text-white">Aparência</h2>
            <button
              type="button"
              onClick={() => {
                onClose()
                returnFocusRef.current?.focus()
              }}
              aria-label="Fechar Aparência"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>

          <section className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Fonte</p>
            <div className="grid grid-cols-1 gap-2">
              {FONT_PRESETS.map((preset) => {
                const selected = activeFont === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-font-preview={preset.id}
                    onClick={() => fontCtx.setTheme(preset.id)}
                    className={`relative flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                      selected
                        ? 'border-sky-300/60 bg-white/10'
                        : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.06]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="font-active-pill"
                        className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-sky-300/50"
                        transition={{ duration: 0.16 }}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-200">
                        <span className="font-medium">{preset.name}</span>
                        <span className="text-[10px] text-slate-400">{preset.displayLabel}</span>
                      </div>
                      <p className="mt-1 truncate text-sm text-white" style={{ fontFamily: 'var(--display-font)' }}>
                        Aa · {preset.sampleTitle}
                      </p>
                      <p className="text-[11px] text-slate-400" style={{ fontFamily: 'var(--ui-font)' }}>
                        {preset.sampleMeta}
                      </p>
                    </div>
                    {selected && <Check className="size-4 shrink-0 text-sky-300" />}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="mt-4 space-y-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Tema</p>
            <div className="grid grid-cols-3 gap-2">
              {THEME_CARDS.map((t) => {
                const selected = activeTheme === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => themeCtx.setTheme(t.id)}
                    className={`relative rounded-xl border p-2 text-left transition ${
                      selected ? 'border-sky-300/70' : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="theme-active-pill"
                        className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-sky-300/60"
                        transition={{ duration: 0.16 }}
                      />
                    )}
                    <div
                      className="flex h-10 items-center justify-center gap-1.5 rounded-lg"
                      style={{ background: t.gradient }}
                    >
                      {t.dots.map((c) => (
                        <span
                          key={c}
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 truncate text-[11px] font-medium text-white">{t.name}</p>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="mt-4 space-y-2.5 border-t border-white/10 pt-3">
            {TOGGLE_ITEMS.map((item) => {
              const checked = prefs[item.key]
              return (
                <div key={item.key} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-200">{item.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() => preferencesStore.setPref(item.key, !checked)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      checked ? 'bg-sky-400/80' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block size-3.5 transform rounded-full bg-white transition-transform ${
                        checked ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              )
            })}
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}