import type { OutfitHistory } from '@/types/app'

export interface WeekDayInfo {
  dateISO: string
  date: Date
  weekdayShort: string
  weekdayLabel: string
  dayNumber: number
  dayMonthLabel: string
}

export interface DiaryWeekDay extends WeekDayInfo {
  isToday: boolean
  isFuture: boolean
  entries: OutfitHistory[]
}

export interface OutfitUsageSummary {
  wornTodayEntry: OutfitHistory | null
  latestWornAt: string | null
  recentBadge: string | null
  totalCount: number
}

const WEEKDAY_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const
const WEEKDAY_FULL = [
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
  'Domingo',
] as const

const MONTH_SHORT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
] as const

const MS_PER_DAY = 24 * 60 * 60 * 1000
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Formata uma data no fuso local como YYYY-MM-DD, evitando desvios de dia causados por UTC.
 */
export function formatLocalDateISO(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Faz o parse seguro de YYYY-MM-DD para meia-noite no horário local.
 */
export function parseLocalDateISO(dateStr: string): Date | null {
  const match = ISO_DATE_RE.exec(dateStr.trim())
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(year, month - 1, day, 0, 0, 0, 0)

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null
  }

  return parsed
}

/**
 * Retorna uma nova Date normalizada para meia-noite local.
 */
export function toLocalMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
}

/**
 * Retorna a segunda-feira (início da semana Seg–Dom) correspondente à data de referência.
 */
export function getWeekStartMonday(referenceDate: Date = new Date()): Date {
  const local = toLocalMidnight(referenceDate)
  const day = local.getDay() // 0 = Dom, 1 = Seg, ..., 6 = Sáb
  const offsetFromMonday = (day + 6) % 7
  local.setDate(local.getDate() - offsetFromMonday)
  return local
}

/**
 * Desloca uma data em N semanas (ex.: -1 para semana anterior, +1 para próxima).
 */
export function shiftWeek(weekStart: Date, deltaWeeks: number): Date {
  const next = toLocalMidnight(weekStart)
  next.setDate(next.getDate() + deltaWeeks * 7)
  return next
}

/**
 * Gera os 7 dias (Seg a Dom) a partir da segunda-feira inicial.
 */
export function getWeekDays(weekStart: Date): WeekDayInfo[] {
  const monday = getWeekStartMonday(weekStart)
  const days: WeekDayInfo[] = []

  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 0, 0, 0, 0)
    const dayStr = String(d.getDate()).padStart(2, '0')
    const monthStr = String(d.getMonth() + 1).padStart(2, '0')

    days.push({
      dateISO: formatLocalDateISO(d),
      date: d,
      weekdayShort: WEEKDAY_SHORT[i],
      weekdayLabel: WEEKDAY_FULL[i],
      dayNumber: d.getDate(),
      dayMonthLabel: `${dayStr}/${monthStr}`,
    })
  }

  return days
}

/**
 * Formata o intervalo da semana para exibição editorial (ex.: "07 – 13 dez 2026").
 */
export function formatWeekRangeLabel(weekStart: Date): string {
  const days = getWeekDays(weekStart)
  const first = days[0].date
  const last = days[6].date

  const firstDay = String(first.getDate()).padStart(2, '0')
  const lastDay = String(last.getDate()).padStart(2, '0')
  const firstMonth = MONTH_SHORT[first.getMonth()]
  const lastMonth = MONTH_SHORT[last.getMonth()]

  if (first.getFullYear() !== last.getFullYear()) {
    return `${firstDay} ${firstMonth} ${first.getFullYear()} – ${lastDay} ${lastMonth} ${last.getFullYear()}`
  }

  if (first.getMonth() !== last.getMonth()) {
    return `${firstDay} ${firstMonth} – ${lastDay} ${lastMonth} ${last.getFullYear()}`
  }

  return `${firstDay} – ${lastDay} ${lastMonth} ${last.getFullYear()}`
}

/**
 * Agrupa registros de `outfit_history` pelos 7 dias da semana especificada (Seg a Dom).
 */
export function groupHistoryByWeek(
  history: OutfitHistory[],
  weekStart: Date,
  referenceDate: Date = new Date()
): DiaryWeekDay[] {
  const todayISO = formatLocalDateISO(referenceDate)
  const weekDays = getWeekDays(weekStart)

  const byDate = new Map<string, OutfitHistory[]>()
  for (const entry of history) {
    if (!entry.worn_at) continue
    const list = byDate.get(entry.worn_at)
    if (list) {
      list.push(entry)
    } else {
      byDate.set(entry.worn_at, [entry])
    }
  }

  return weekDays.map((day) => {
    const entries = (byDate.get(day.dateISO) ?? []).slice().sort((a, b) => {
      const timeA = a.created_at ? Date.parse(a.created_at) : 0
      const timeB = b.created_at ? Date.parse(b.created_at) : 0
      return timeA - timeB
    })

    return {
      ...day,
      isToday: day.dateISO === todayISO,
      isFuture: day.dateISO > todayISO,
      entries,
    }
  })
}

/**
 * Calcula quantos dias se passaram desde `wornAt` (YYYY-MM-DD) até `referenceDate`.
 * Usa UTC midnight após parse seguro para evitar distorções de horário de verão.
 */
export function getDaysSinceWorn(
  wornAt: string | null | undefined,
  referenceDate: Date = new Date()
): number | null {
  if (!wornAt) return null
  const parsedWorn = parseLocalDateISO(wornAt)
  if (!parsedWorn) return null

  const ref = toLocalMidnight(referenceDate)
  const utcWorn = Date.UTC(parsedWorn.getFullYear(), parsedWorn.getMonth(), parsedWorn.getDate())
  const utcRef = Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate())

  const diffDays = Math.round((utcRef - utcWorn) / MS_PER_DAY)
  return diffDays >= 0 ? diffDays : null
}

/**
 * Retorna rótulo amigável para uso recente (últimos `maxDays` dias), ou null se fora da janela.
 */
export function formatLastWornBadge(
  wornAt: string | null | undefined,
  referenceDate: Date = new Date(),
  maxDays = 7
): string | null {
  const days = getDaysSinceWorn(wornAt, referenceDate)
  if (days === null || days > maxDays) return null
  if (days === 0) return 'Usado hoje'
  if (days === 1) return 'Usado há 1 dia'
  return `Usado há ${days} dias`
}

function summarizeOutfitEntries(
  outfitEntries: OutfitHistory[],
  todayISO: string,
  referenceDate: Date
): OutfitUsageSummary {
  let wornTodayEntry: OutfitHistory | null = null
  let latestWornAt: string | null = null

  for (const entry of outfitEntries) {
    if (!entry.worn_at) continue

    if (entry.worn_at === todayISO && !wornTodayEntry) {
      wornTodayEntry = entry
    }

    if (entry.worn_at <= todayISO && (!latestWornAt || entry.worn_at > latestWornAt)) {
      latestWornAt = entry.worn_at
    }
  }

  return {
    wornTodayEntry,
    latestWornAt,
    recentBadge: formatLastWornBadge(latestWornAt, referenceDate),
    totalCount: outfitEntries.length,
  }
}

/**
 * Resume o histórico de uso de um outfit específico para exibição nos cards e detalhe.
 */
export function getOutfitUsageSummary(
  history: OutfitHistory[],
  outfitId: string,
  referenceDate: Date = new Date()
): OutfitUsageSummary {
  const todayISO = formatLocalDateISO(referenceDate)
  const outfitEntries = history.filter((entry) => entry.outfit_id === outfitId)
  return summarizeOutfitEntries(outfitEntries, todayISO, referenceDate)
}

/**
 * Constrói um mapa de resumo por `outfit_id` para lookup O(1) nas listas do Lookbook.
 */
export function buildOutfitUsageMap(
  history: OutfitHistory[],
  referenceDate: Date = new Date()
): Record<string, OutfitUsageSummary> {
  const todayISO = formatLocalDateISO(referenceDate)
  const grouped = new Map<string, OutfitHistory[]>()

  for (const entry of history) {
    if (!entry.outfit_id) continue
    const list = grouped.get(entry.outfit_id)
    if (list) {
      list.push(entry)
    } else {
      grouped.set(entry.outfit_id, [entry])
    }
  }

  const map: Record<string, OutfitUsageSummary> = {}
  for (const [outfitId, entries] of grouped.entries()) {
    map[outfitId] = summarizeOutfitEntries(entries, todayISO, referenceDate)
  }

  return map
}
