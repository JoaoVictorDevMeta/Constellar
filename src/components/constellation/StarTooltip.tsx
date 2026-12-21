interface Props {
  title: string
  subtitle: string
  /** Âncora (px, dentro da camada). */
  x: number
  y: number
  /** Largura da camada, para não vazar pela lateral. */
  containerWidth: number
}

/** Rótulo flutuante ao passar o mouse / focar numa estrela. */
export function StarTooltip({ title, subtitle, x, y, containerWidth }: Props) {
  const left = Math.min(Math.max(x, 110), Math.max(110, containerWidth - 110))
  return (
    <div
      role="tooltip"
      className="glass pointer-events-none absolute z-20 w-max max-w-[220px] -translate-x-1/2 -translate-y-full rounded-xl px-3 py-2"
      style={{ left, top: y - 28 }}
    >
      <p className="text-[13px] leading-snug text-white/90">{title}</p>
      <p className="mt-0.5 text-[11px] text-sky-200/60">{subtitle}</p>
    </div>
  )
}
