import { Palette } from 'lucide-react'
import type { RefObject } from 'react'

interface Props {
  pending: number
  done: number
  constellations: number
  appearanceOpen: boolean
  onToggleAppearance: () => void
  appearanceButtonRef: RefObject<HTMLButtonElement | null>
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dd className="font-display text-lg leading-none text-white/90">{value}</dd>
      <dt className="text-[11px] text-slate-400">{label}</dt>
    </div>
  )
}

export function SkyHeader({
  pending,
  done,
  constellations,
  appearanceOpen,
  onToggleAppearance,
  appearanceButtonRef,
}: Props) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.3em] text-sky-200/50">Constellar</p>
        <h1 className="font-display text-3xl text-white/90 sm:text-4xl">Seu céu</h1>
      </div>
      <div className="pointer-events-auto flex items-center gap-2.5">
        <dl className="glass flex gap-5 rounded-full px-5 py-2.5">
          <Stat value={pending} label="a concluir" />
          <Stat value={done} label="concluídas" />
          <Stat value={constellations} label="constelações" />
        </dl>
        <button
          ref={appearanceButtonRef}
          type="button"
          onClick={onToggleAppearance}
          aria-expanded={appearanceOpen}
          aria-label="Aparência"
          className="glass flex size-10 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/10 hover:text-white"
        >
          <Palette className="size-4" />
        </button>
      </div>
    </header>
  )
}