import type { CSSProperties } from 'react'
import { SKY_BLOBS } from '@/lib/constellation/config'
import styles from './constellation.module.css'

type CSSVars = CSSProperties & Record<`--${string}`, string | number>

/**
 * Céu preto + blurs azuis. Sem JS: gradientes radiais (baratos) que derivam devagar.
 * O parallax chega por CSS (`--par-x/--par-y`, definidos por useParallax num elemento pai).
 */
export function SkyBackdrop() {
  return (
    <div aria-hidden className={styles.backdrop}>
      {SKY_BLOBS.map((b) => (
        <div
          key={b.id}
          className={styles.blobWrap}
          style={
            {
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: `${b.size}vmax`,
              height: `${b.size}vmax`,
              '--depth': b.depth,
            } as CSSVars
          }
        >
          <div
            className={styles.blob}
            style={
              {
                background: `radial-gradient(closest-side, rgba(${b.rgb}, ${b.alpha}) 0%, rgba(${b.rgb}, ${(b.alpha * 0.55).toFixed(3)}) 38%, rgba(${b.rgb}, ${(b.alpha * 0.18).toFixed(3)}) 68%, rgba(${b.rgb}, 0) 100%)`,
                '--drift-dur': `${b.drift}s`,
              } as CSSVars
            }
          />
        </div>
      ))}
      <div className={styles.vignette} />
    </div>
  )
}
