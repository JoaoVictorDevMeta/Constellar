interface Props {
  title: string
  subtitle: string
  x: number
  y: number
}

export function StarTooltip({ title, subtitle, x, y }: Props) {
  return (
    <div
      role="tooltip"
      className="glass pointer-events-none absolute z-20 w-max max-w-[220px] rounded-xl px-3 py-2"
      style={{
        left: x,
        top: y - 16,
        transform: 'translate(-50%, -100%) scale(calc(1 / var(--zoom, 1)))',
        transformOrigin: 'bottom center',
      }}
    >
      <p className="text-[13px] leading-snug text-white/90">{title}</p>
      <p className="mt-0.5 text-[11px] text-sky-200/60">{subtitle}</p>
    </div>
  )
}
