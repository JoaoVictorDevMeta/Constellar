# ADR 0004 — Renderização do céu: Canvas para o cenário, SVG para as tasks

**Status:** aceita · **Data:** 2026-12-20

## Contexto
A tela de tasks é um céu com (a) centenas de pontos quase invisíveis com parallax e (b) dezenas de estrelas
interativas (tasks) que precisam de hover, foco por teclado e leitores de tela.

## Decisão
- **Cenário (pontos brancos): Canvas 2D** num único `<canvas>`. Centenas de pontos redesenhados por frame
  custam pouco em canvas e muito em DOM.
- **Tasks: SVG** com um `<g role="button">` por task. Ganhamos acessibilidade (`aria-label`, foco, Enter/Espaço),
  hit-testing e animações CSS sem código. Escala bem para centenas de tasks.
- **Blurs azuis: gradientes radiais em CSS** (não `filter: blur`), animados só com `transform`.
- **Brilho das estrelas:** gradiente radial no SVG em vez de `feGaussianBlur` (mais barato, visual equivalente).
- **Posições:** sorteio determinístico (PRNG com seed) + persistência das posições já decididas.
- Sem dependências novas (nem Framer Motion) nesta etapa.

## Consequências
- Parallax do cenário roda em `requestAnimationFrame`; a atualização de `--par-x/--par-y` fica restrita ao
  contêiner dos blurs para não invalidar o estilo do SVG.
- Se passarmos de ~2 mil tasks visíveis, reavaliar (canvas para as tasks + camada de acessibilidade).
- As posições hoje vivem em `localStorage`; o destino é `Task.skyX/skyY` no banco.
