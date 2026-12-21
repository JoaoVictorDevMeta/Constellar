import { SPIKE_SHAPE } from './config'

interface SpikeShape {
  spikes: number
  pattern: number[]
  inner: number
  radius: number
}

const pt = (angle: number, r: number) => `${(Math.cos(angle) * r).toFixed(2)} ${(Math.sin(angle) * r).toFixed(2)}`

/**
 * Path de uma estrela de pontas finas centrada em (0,0).
 * `pattern` se repete em volta: [1, .28, .55, .28] = ponta longa, curta, média, curta.
 */
export function spikePath({ spikes, pattern, inner, radius }: SpikeShape = SPIKE_SHAPE): string {
  const step = (Math.PI * 2) / spikes
  const pts: string[] = []
  for (let i = 0; i < spikes; i++) {
    const angle = -Math.PI / 2 + i * step
    pts.push(pt(angle, radius * pattern[i % pattern.length]))
    pts.push(pt(angle + step / 2, radius * inner))
  }
  return `M${pts.join('L')}Z`
}
