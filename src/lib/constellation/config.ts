export interface LayoutConfig {
  padding: { top: number; right: number; bottom: number; left: number }
  minStarDistance: number
  constellationGap: number
  boxGap: number
  segmentGapRatio: number
  worldPacking: number
  worldMin: { width: number; height: number }
  worldPadding: number
  hintRadius: number
  linkDistance: { min: number; max: number }
  candidatesPerStar: number
  rootCandidates: number
  referenceSize: number
  minScale: number
  maxScale: number
}

export const SKY_LAYOUT: LayoutConfig = {
  padding: { top: 180, right: 160, bottom: 200, left: 160 },
  minStarDistance: 210,
  constellationGap: 900,
  boxGap: 500,
  segmentGapRatio: 0.6,
  worldPacking: 0.2,
  worldMin: { width: 4800, height: 3000 },
  worldPadding: 400,
  hintRadius: 1400,
  linkDistance: { min: 200, max: 340 },
  candidatesPerStar: 42,
  rootCandidates: 56,
  referenceSize: 900,
  minScale: 0.7,
  maxScale: 1.35,
}

export const CAMERA = {
  minZoom: 0.1,
  maxZoom: 1.8,
  focusZoom: 1,
  frameMaxZoom: 1.15,
  framePadding: 90,
  ensureMargin: 84,
  zoomStep: 1.4,
  wheelSensitivity: 0.0015,
  pinchWheelSensitivity: 0.012,
  dragThreshold: 5,
  inertiaDecay: 0.93,
  smoothingEase: 0.18,
  sectorSize: 1200,
  warpSpeedThreshold: 8,
  lod: {
    far: 0.4,
    mid: 0.8,
  },
} as const

export const STAR = {
  pending: {
    spikeRadius: 17,
    urgencyBonus: 7,
    coreRadius: 2.3,
    glowRadius: 30,
    glowOpacity: 0.5,
    glowUrgencyBonus: 0.35,
  },
  done: { coreRadius: 3.3, haloRadius: 11.5 },
  hitRadius: 20,
  linkInset: 13,
  rotationJitterDeg: 12,
  twinkleSeconds: [3, 6] as [number, number],
  urgencyWindowDays: 7,
}

export const SPIKE_SHAPE = {
  spikes: 16,
  pattern: [1, 0.28, 0.55, 0.28],
  inner: 0.13,
  radius: 100,
}

export const APPEAR = {
  baseMs: 250,
  constellationStaggerMs: 420,
  nodeStaggerMs: 230,
}

export interface StarLayer {
  share: number
  depth: number
  radius: [number, number]
  alpha: [number, number]
  drift: number
  twinkleShare: number
  cameraFactor: number
}

export const STARFIELD = {
  seed: 'constellar-sky',
  areaPerStar: 3200,
  minStars: 140,
  maxStars: 900,
  layers: [
    { share: 0.62, depth: 6, radius: [0.35, 0.7], alpha: [0.12, 0.3], drift: 0.6, twinkleShare: 0.15, cameraFactor: 0.25 },
    { share: 0.28, depth: 14, radius: [0.5, 0.95], alpha: [0.18, 0.4], drift: 1.2, twinkleShare: 0.25, cameraFactor: 0.55 },
    { share: 0.1, depth: 26, radius: [0.7, 1.25], alpha: [0.25, 0.5], drift: 2.2, twinkleShare: 0.35, cameraFactor: 1.0 },
  ] as StarLayer[],
}

export const PARALLAX = {
  smoothing: 0.06,
  idleAfterMs: 4000,
  idleAmplitude: 0.22,
}

export interface SkyBlob {
  id: string
  x: number
  y: number
  size: number
  tokenVar: string
  depth: number
  drift: number
  rx?: number
  ry?: number
  rotationDeg?: number
}

export const SKY_BLOBS: SkyBlob[] = [
  { id: 'deep-top-left', x: 14, y: 12, size: 70, tokenVar: '--nebula-1', depth: 22, drift: 70, rx: 1.25, ry: 0.82, rotationDeg: -14 },
  { id: 'royal-right', x: 86, y: 38, size: 58, tokenVar: '--nebula-2', depth: 34, drift: 58, rx: 1.1, ry: 0.92, rotationDeg: 18 },
  { id: 'navy-bottom', x: 48, y: 108, size: 90, tokenVar: '--nebula-3', depth: 14, drift: 84, rx: 1.4, ry: 0.72, rotationDeg: -6 },
  { id: 'indigo-left', x: 6, y: 78, size: 52, tokenVar: '--nebula-4', depth: 28, drift: 64, rx: 1.05, ry: 0.95, rotationDeg: 24 },
  { id: 'cyan-accent', x: 66, y: 62, size: 34, tokenVar: '--nebula-5', depth: 40, drift: 52, rx: 1.2, ry: 0.85, rotationDeg: -22 },
]