'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, X } from 'lucide-react'
import { useTheme } from 'next-themes'
import { FONT_PRESETS } from '@/lib/constellation/fonts'
import { fontStore } from '@/lib/constellation/fontStore'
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
  const storedFont = useSyncExternalStore(
    fontStore.subscribe,
    fontStore.getSnapshot,
    fontStore.getServerSnapshot,
  )

  const themeCtx = useTheme()

  const activeTheme = mounted ? (themeCtx.theme as ThemeId) || 'atual' : 'atual'
  const activeFont: FontPresetId = mounted ? storedFont : 'normal'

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
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto fixed inset-y-0 right-0 z-40 flex w-[min(92vw,390px)] flex-col overflow-y-auto border-l border-zinc-700/70 bg-[#18191e] p-5 shadow-2xl outline-none"
        >
          <div className="flex items-center justify-between border-b border-zinc-700/60 pb-3.5">
            <h2 className="font-display text-base text-white">Aparência</h2>
            <button
              type="button"
              onClick={() => {
                onClose()
                returnFocusRef.current?.focus()
              }}
              aria-label="Fechar Aparência"
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>

          <section className="mt-4 space-y-2.5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-400">Fonte e estilo</p>
            <div className="grid grid-cols-1 gap-2">
              {FONT_PRESETS.map((preset) => {
                const selected = activeFont === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-font-preview={preset.id}
                    aria-pressed={selected}
                    onClick={() => fontStore.setFont(preset.id)}
                    className={`relative flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      selected
                        ? 'border-sky-400/70 bg-[#252a34]'
                        : 'border-zinc-700/60 bg-[#21232a] hover:border-zinc-500/80 hover:bg-[#272a33]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="font-active-pill"
                        className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-sky-400/50"
                        transition={{ duration: 0.16 }}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-zinc-200">
                        <span className="font-medium">{preset.name}</span>
                        <span className="text-[10px] text-zinc-400">{preset.displayLabel}</span>
                      </div>
                      <p
                        className="mt-1 truncate text-sm text-white"
                        style={{
                          fontFamily: 'var(--display-font)',
                          letterSpacing: 'var(--display-tracking)',
                        }}
                      >
                        Aa · {preset.sampleTitle}
                      </p>
                      <p className="text-[11px] text-zinc-400" style={{ fontFamily: 'var(--mono-font)' }}>
                        {preset.sampleMeta}
                      </p>
                    </div>
                    {selected && <Check className="size-4 shrink-0 text-sky-300" />}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="mt-5 space-y-2.5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-400">Tema</p>
            <div className="grid grid-cols-3 gap-2">
              {THEME_CARDS.map((t) => {
                const selected = activeTheme === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => themeCtx.setTheme(t.id)}
                    className={`relative rounded-xl border p-2 text-left transition ${
                      selected
                        ? 'border-sky-400/75 bg-[#252a34]'
                        : 'border-zinc-700/60 bg-[#21232a] hover:border-zinc-500/80 hover:bg-[#272a33]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="theme-active-pill"
                        className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-sky-400/60"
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

          <section className="mt-5 space-y-2.5 border-t border-zinc-700/60 pt-4">
            {TOGGLE_ITEMS.map((item) => {
              const checked = prefs[item.key]
              return (
                <div key={item.key} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-zinc-200">{item.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() => preferencesStore.setPref(item.key, !checked)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      checked ? 'bg-sky-400/85' : 'bg-zinc-700'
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