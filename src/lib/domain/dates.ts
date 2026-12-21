/**
 * Helpers de data. ATENÇÃO: ainda NÃO são conscientes de timezone do usuário.
 * Na semana 2 (docs/projeto) isto vira timezone-aware (User.timezone) com testes de borda.
 */

const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

export function formatDueLabel(dueAt: string | null, now: number, done = false): string {
  if (done) return 'Concluída'
  if (!dueAt) return 'Sem prazo'

  const diff = Date.parse(dueAt) - now
  if (Number.isNaN(diff)) return 'Sem prazo'

  if (diff < 0) {
    const days = Math.ceil(-diff / DAY_MS)
    if (-diff < HOUR_MS) return 'Atrasada'
    return days === 1 ? 'Atrasada há 1 dia' : `Atrasada há ${days} dias`
  }
  if (diff < DAY_MS) return `Vence em ${Math.max(1, Math.round(diff / HOUR_MS))} h`
  const days = Math.ceil(diff / DAY_MS)
  return days === 1 ? 'Vence em 1 dia' : `Vence em ${days} dias`
}

export function formatDueDate(dueAt: string | null): string {
  if (!dueAt) return '—'
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(dueAt))
}
