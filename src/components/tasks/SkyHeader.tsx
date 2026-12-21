interface Props {
  pending: number
  done: number
  constellations: number
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dd className="font-display text-lg leading-none text-white/90">{value}</dd>
      <dt className="text-[11px] text-slate-400">{label}</dt>
    </div>
  )
}

/** Título + contadores. O wrapper ignora o ponteiro para não bloquear o céu. */
export function SkyHeader({ pending, done, constellations }: Props) {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-4 p-5 sm:p-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.3em] text-sky-200/50">Constellar</p>
        <h1 className="font-display text-3xl text-white/90 sm:text-4xl">Seu céu</h1>
      </div>
      <dl className="glass pointer-events-auto flex gap-5 rounded-full px-5 py-2.5">
        <Stat value={pending} label="a concluir" />
        <Stat value={done} label="concluídas" />
        <Stat value={constellations} label="constelações" />
      </dl>
    </header>
  )
}
