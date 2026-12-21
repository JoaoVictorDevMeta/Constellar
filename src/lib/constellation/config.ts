/**
 * Todo o ajuste fino visual do céu mora aqui.
 * Se algo "não está com a cara certa", mexa nestes números antes de mexer nos componentes.
 * Cores ficam em CSS variables (src/app/globals.css); aqui só números e formas.
 */

/* ───────────── Layout (posicionamento das estrelas) ───────────── */

export interface LayoutConfig {
  /** Área reservada para o HUD, em px (limitada a 22% de cada dimensão). */
  padding: { top: number; right: number; bottom: number; left: number }
  /** Distância mínima entre estrelas da MESMA constelação (px, tela de referência). */
  minStarDistance: number
  /** Distância mínima entre estrelas de constelações DIFERENTES. */
  constellationGap: number
  /** Comprimento permitido de uma ligação entre duas estrelas. */
  linkDistance: { min: number; max: number }
  /** Quantas posições sorteadas são avaliadas para cada nova estrela. */
  candidatesPerStar: number
  /** Quantos centros sorteados são avaliados para cada nova constelação. */
  rootCandidates: number
  /** Tela de referência (menor dimensão, px). Telas menores escalam as distâncias. */
  referenceSize: number
  minScale: number
  maxScale: number
}

export const SKY_LAYOUT: LayoutConfig = {
  padding: { top: 110, right: 56, bottom: 150, left: 56 },
  minStarDistance: 130,
  constellationGap: 360,
  linkDistance: { min: 135, max: 230 },
  candidatesPerStar: 36,
  rootCandidates: 48,
  referenceSize: 820,
  minScale: 0.55,
  maxScale: 1.2,
}

/* ───────────── Estrelas das tasks ───────────── */

export const STAR = {
  /** Task a concluir: estrela de pontas, levemente amarelada → branca, maior. */
  pending: {
    spikeRadius: 17,
    /** Acréscimo no raio quando o prazo está próximo (0..1 × bônus). */
    urgencyBonus: 7,
    coreRadius: 2.3,
    glowRadius: 30,
    glowOpacity: 0.5,
    glowUrgencyBonus: 0.35,
  },
  /** Task concluída: círculo pulsando + halo azul escuro translúcido, menor. */
  done: { coreRadius: 3.3, haloRadius: 11.5 },
  /** Raio da área clicável/hover. */
  hitRadius: 20,
  /** Quanto as linhas "recuam" a partir do centro de cada estrela. */
  linkInset: 13,
  /** Rotação aleatória (±graus) para as estrelas não ficarem idênticas. */
  rotationJitterDeg: 12,
  /** Duração do "piscar" (segundos, sorteada por estrela). */
  twinkleSeconds: [3, 6] as [number, number],
  /** Prazo mais perto que isto (dias) começa a "brilhar mais". */
  urgencyWindowDays: 7,
}

/** Formato das pontas: 16 pontas — 4 longas (cardeais), 4 médias (diagonais), 8 curtas. */
export const SPIKE_SHAPE = {
  spikes: 16,
  pattern: [1, 0.28, 0.55, 0.28],
  inner: 0.13,
  radius: 100,
}

/** Animação de "formação" das constelações ao carregar. */
export const APPEAR = {
  baseMs: 250,
  constellationStaggerMs: 420,
  nodeStaggerMs: 230,
}

/* ───────────── Estrelas do cenário (pontos brancos) ───────────── */

export interface StarLayer {
  /** Fração das estrelas nesta camada. */
  share: number
  /** Deslocamento máximo do parallax (px). Camadas "mais perto" se movem mais. */
  depth: number
  radius: [number, number]
  alpha: [number, number]
  /** Deriva lenta (px/s). */
  drift: number
  /** Fração das estrelas desta camada que piscam. */
  twinkleShare: number
}

export const STARFIELD = {
  seed: 'constellar-sky',
  /** 1 estrela a cada N px² (1920×1080 ≈ 650 estrelas). */
  areaPerStar: 3200,
  minStars: 140,
  maxStars: 900,
  layers: [
    { share: 0.62, depth: 6, radius: [0.35, 0.7], alpha: [0.12, 0.3], drift: 0.6, twinkleShare: 0.15 },
    { share: 0.28, depth: 14, radius: [0.5, 0.95], alpha: [0.18, 0.4], drift: 1.2, twinkleShare: 0.25 },
    { share: 0.1, depth: 26, radius: [0.7, 1.25], alpha: [0.25, 0.5], drift: 2.2, twinkleShare: 0.35 },
  ] as StarLayer[],
}

/* ───────────── Parallax ───────────── */

export const PARALLAX = {
  /** 0..1 — quanto menor, mais "pesado/suave" o movimento. */
  smoothing: 0.06,
  /** Sem mexer o mouse por este tempo, o céu balança sozinho (útil no celular). */
  idleAfterMs: 4000,
  /** Amplitude do balanço automático (0..1 do deslocamento máximo). */
  idleAmplitude: 0.22,
}

/* ───────────── Blurs azuis do fundo ───────────── */

export interface SkyBlob {
  id: string
  /** Centro, em % da tela. */
  x: number
  y: number
  /** Diâmetro em vmax. */
  size: number
  /** rgb "r, g, b" */
  rgb: string
  alpha: number
  /** Deslocamento máximo do parallax (px). */
  depth: number
  /** Duração da deriva lenta (s). */
  drift: number
}

export const SKY_BLOBS: SkyBlob[] = [
  { id: 'deep-top-left', x: 14, y: 12, size: 70, rgb: '20, 40, 100', alpha: 0.18, depth: 22, drift: 70 },
  { id: 'royal-right',   x: 86, y: 38, size: 58, rgb: '20, 52, 140', alpha: 0.09, depth: 34, drift: 58 },
  { id: 'navy-bottom',   x: 48, y: 108, size: 90, rgb: '15, 25, 60',  alpha: 0.28, depth: 14, drift: 84 },
  { id: 'indigo-left',   x: 6,  y: 78, size: 52, rgb: '32, 30, 90',  alpha: 0.12, depth: 28, drift: 64 },
  { id: 'cyan-accent',   x: 66, y: 62, size: 34, rgb: '10, 75, 95',  alpha: 0.06, depth: 40, drift: 52 },
]