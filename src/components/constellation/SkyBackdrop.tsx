import type { CSSProperties } from 'react'
import { SKY_BLOBS } from '@/lib/constellation/config'
import styles from './constellation.module.css'

type CSSVars = CSSProperties & Record<`--${string}`, string | number>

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
                background: `radial-gradient(closest-side, rgba(var(${b.tokenVar})) 0%, rgba(var(${b.tokenVar}), 0.35) 55%, transparent 100%)`,
                transform: `rotate(${b.rotationDeg ?? 0}deg) scale(${b.rx ?? 1}, ${b.ry ?? 1})`,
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