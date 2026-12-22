import type { SkyLink, SkyTask } from '@/lib/constellation/types'

/**
 * Dados de demonstração para a tela de tasks (enquanto não há banco).
 * Datas são relativas a "agora" para o céu sempre ter prazos próximos e atrasados.
 * Remover quando a página passar a ler do repositório.
 */

const DAY = 86_400_000

export function getMockSkyGraph(now: number): { tasks: SkyTask[]; links: SkyLink[] } {
  const due = (days: number) => new Date(now + days * DAY).toISOString()
  const t = (
    id: string,
    title: string,
    status: SkyTask['status'],
    days: number | null,
    areaName: string,
    areaKind: NonNullable<SkyTask['areaKind']>,
  ): SkyTask => ({ id, title, status, dueAt: days === null ? null : due(days), areaName, areaKind })

  const tasks: SkyTask[] = [
    // Cálculo II
    t('t01', 'Prova P2 de Cálculo II', 'PENDING', 3, 'Cálculo II', 'ACADEMIC'),
    t('t02', 'Lista 5 — integrais', 'DONE', -2, 'Cálculo II', 'ACADEMIC'),
    {
      ...t('t03', 'Lista 6 — séries', 'PENDING', 1.5, 'Cálculo II', 'ACADEMIC'),
      priority: 'HIGH',
      estimatedMinutes: 90,
      subtasks: [
        { id: 'st04', title: 'Questões 1 a 6', done: true },
        { id: 'st05', title: 'Questões 7 a 12', done: false },
      ],
    },
    t('t04', 'Revisar capítulo 7', 'DONE', -4, 'Cálculo II', 'ACADEMIC'),
    t('t05', 'Monitoria de dúvidas', 'PENDING', 2, 'Cálculo II', 'ACADEMIC'),
    // TCC
    t('t06', 'Revisão bibliográfica', 'DONE', -12, 'TCC', 'ACADEMIC'),
    t('t07', 'Escrever metodologia', 'PENDING', 6, 'TCC', 'ACADEMIC'),
    t('t08', 'Rodar experimentos', 'PENDING', -1, 'TCC', 'ACADEMIC'),
    t('t09', 'Analisar resultados', 'PENDING', 14, 'TCC', 'ACADEMIC'),
    t('t10', 'Montar slides da defesa', 'PENDING', 30, 'TCC', 'ACADEMIC'),
    t('t11', 'Marcar banca', 'IN_PROGRESS', 9, 'TCC', 'ACADEMIC'),
    // Estágio
    t('t12', 'Enviar currículo', 'DONE', -6, 'Estágio', 'WORK'),
    t('t13', 'Entrevista técnica', 'PENDING', 4, 'Estágio', 'WORK'),
    t('t14', 'Teste de lógica online', 'PENDING', 2.5, 'Estágio', 'WORK'),
    // Constellar
    t('t15', 'Configurar projeto e CI', 'DONE', -9, 'Constellar', 'PERSONAL'),
    t('t16', 'Login com Google', 'IN_PROGRESS', 5, 'Constellar', 'PERSONAL'),
    t('t17', 'Schema do Prisma', 'DONE', -3, 'Constellar', 'PERSONAL'),
    t('t18', 'Tela de tasks', 'PENDING', 8, 'Constellar', 'PERSONAL'),
    // Redes
    t('t19', 'Laboratório 3 de Redes', 'PENDING', 2, 'Redes', 'ACADEMIC'),
    t('t20', 'Relatório do laboratório', 'PENDING', 5, 'Redes', 'ACADEMIC'),
    // Soltas (cada uma é uma constelação)
    t('t21', 'Renovar documento', 'PENDING', 20, 'Casa', 'PERSONAL'),
    t('t22', 'Ir ao mercado', 'PENDING', 0.4, 'Casa', 'PERSONAL'),
    t('t23', 'Consulta no dentista', 'PENDING', 11, 'Saúde', 'PERSONAL'),
    t('t24', 'Ligar para o banco', 'PENDING', -3, 'Casa', 'PERSONAL'),
    t('t25', 'Treino de sexta', 'DONE', -1, 'Saúde', 'PERSONAL'),
    t('t26', 'Presente de aniversário', 'PENDING', 12, 'Casa', 'PERSONAL'),
    t('t27', 'Ler artigo sobre RAG', 'PENDING', null, 'Estudos', 'ACADEMIC'),
    {
      ...t('t28', 'Prova P2 de Cálculo II', 'PENDING', 3, 'Cálculo II', 'ACADEMIC'),
      priority: 'URGENT',
      estimatedMinutes: 180,
      description: 'Foco em séries de Taylor, testes de convergência e integrais impróprias.',
      tags: ['prova', 'peso-2'],
      subtasks: [
        { id: 'st01', title: 'Revisar resumo de séries', done: true },
        { id: 'st02', title: 'Refazer prova antiga (2025.2)', done: false },
        { id: 'st03', title: 'Resolver 5 exercícios de Taylor', done: false },
      ],
    },
  ]

  const links: SkyLink[] = [
    { from: 't01', to: 't02' }, { from: 't01', to: 't03' }, { from: 't03', to: 't04' }, { from: 't01', to: 't05' },
    { from: 't06', to: 't07' }, { from: 't07', to: 't08' }, { from: 't08', to: 't09' }, { from: 't09', to: 't10' }, { from: 't10', to: 't11' },
    { from: 't12', to: 't13' }, { from: 't13', to: 't14' },
    { from: 't15', to: 't16' }, { from: 't16', to: 't17' }, { from: 't16', to: 't18' },
    { from: 't19', to: 't20' },
  ]

  return { tasks, links }
}
