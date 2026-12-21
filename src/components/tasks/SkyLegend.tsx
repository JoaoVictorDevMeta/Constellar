/** Legenda discreta no canto (escondida em telas pequenas). */
export function SkyLegend() {
  return (
    <ul className="pointer-events-none absolute bottom-6 left-8 z-10 hidden gap-5 text-[11px] text-slate-400 sm:flex">
      <li className="flex items-center gap-2">
        <span aria-hidden className="text-base leading-none text-amber-100">✦</span> a concluir
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="inline-block size-2.5 rounded-full bg-sky-200 ring-4 ring-blue-900/60" /> concluída
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="text-base leading-none text-red-300">✦</span> atrasada
      </li>
    </ul>
  )
}
