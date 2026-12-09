import { describe, expect, it } from 'vitest'
import type { OutfitHistory } from '@/types/app'
import {
  buildOutfitUsageMap,
  formatLastWornBadge,
  formatLocalDateISO,
  formatWeekRangeLabel,
  getDaysSinceWorn,
  getOutfitUsageSummary,
  getWeekDays,
  getWeekStartMonday,
  groupHistoryByWeek,
  parseLocalDateISO,
  shiftWeek,
} from './outfit-history'

function makeHistory(overrides: Partial<OutfitHistory> = {}): OutfitHistory {
  return {
    id: 'hist-1',
    user_id: 'user-1',
    outfit_id: 'outfit-1',
    worn_at: '2026-12-09',
    occasion: 'Trabalho',
    created_at: '2026-12-09T12:00:00.000Z',
    ...overrides,
  }
}

describe('formatLocalDateISO & parseLocalDateISO', () => {
  it('formata data local como YYYY-MM-DD sem deslocamento UTC tarde da noite', () => {
    const lateNight = new Date(2026, 11, 9, 23, 55, 0) // 09/12/2026 23:55 local
    expect(formatLocalDateISO(lateNight)).toBe('2026-12-09')
  })

  it('faz parse seguro de string válida e rejeita datas inválidas', () => {
    const parsed = parseLocalDateISO('2026-02-28')
    expect(parsed).not.toBeNull()
    expect(parsed?.getFullYear()).toBe(2026)
    expect(parsed?.getMonth()).toBe(1)
    expect(parsed?.getDate()).toBe(28)

    expect(parseLocalDateISO('2026-02-30')).toBeNull()
    expect(parseLocalDateISO('2026-13-01')).toBeNull()
    expect(parseLocalDateISO('invalido')).toBeNull()
  })
})

describe('getWeekStartMonday, shiftWeek, getWeekDays & formatWeekRangeLabel', () => {
  it('encontra segunda-feira corretamente para quarta-feira, segunda-feira e domingo', () => {
    // 2026-12-09 é quarta-feira; segunda é 2026-12-07
    expect(formatLocalDateISO(getWeekStartMonday(new Date(2026, 11, 9)))).toBe('2026-12-07')
    // segunda-feira -> ela mesma
    expect(formatLocalDateISO(getWeekStartMonday(new Date(2026, 11, 7)))).toBe('2026-12-07')
    // domingo 2026-12-13 -> segunda 2026-12-07
    expect(formatLocalDateISO(getWeekStartMonday(new Date(2026, 11, 13)))).toBe('2026-12-07')
  })

  it('gera os 7 dias Seg–Dom e navega semanas com shiftWeek', () => {
    const monday = getWeekStartMonday(new Date(2026, 11, 9))
    const days = getWeekDays(monday)

    expect(days).toHaveLength(7)
    expect(days[0]).toMatchObject({
      dateISO: '2026-12-07',
      weekdayShort: 'Seg',
      weekdayLabel: 'Segunda',
      dayMonthLabel: '07/12',
    })
    expect(days[6]).toMatchObject({
      dateISO: '2026-12-13',
      weekdayShort: 'Dom',
      weekdayLabel: 'Domingo',
      dayMonthLabel: '13/12',
    })

    expect(formatLocalDateISO(shiftWeek(monday, -1))).toBe('2026-11-30')
    expect(formatLocalDateISO(shiftWeek(monday, 1))).toBe('2026-12-14')
  })

  it('formata o intervalo da semana no mesmo mês, entre meses e entre anos', () => {
    expect(formatWeekRangeLabel(new Date(2026, 11, 7))).toBe('07 – 13 dez 2026')
    expect(formatWeekRangeLabel(new Date(2026, 10, 30))).toBe('30 nov – 06 dez 2026')
    expect(formatWeekRangeLabel(new Date(2026, 11, 28))).toBe('28 dez 2026 – 03 jan 2027')
  })
})

describe('groupHistoryByWeek', () => {
  it('agrupa registros nos dias da semana, ordena por created_at e marca hoje/futuro', () => {
    const ref = new Date(2026, 11, 9, 18, 0, 0) // Quarta 09/12
    const weekStart = getWeekStartMonday(ref)

    const history: OutfitHistory[] = [
      makeHistory({
        id: 'h-wed-2',
        outfit_id: 'o-2',
        worn_at: '2026-12-09',
        created_at: '2026-12-09T20:00:00.000Z',
      }),
      makeHistory({
        id: 'h-wed-1',
        outfit_id: 'o-1',
        worn_at: '2026-12-09',
        created_at: '2026-12-09T09:00:00.000Z',
      }),
      makeHistory({
        id: 'h-mon',
        outfit_id: 'o-3',
        worn_at: '2026-12-07',
        created_at: '2026-12-07T10:00:00.000Z',
      }),
      makeHistory({
        id: 'h-other-week',
        outfit_id: 'o-4',
        worn_at: '2026-11-30',
      }),
    ]

    const grouped = groupHistoryByWeek(history, weekStart, ref)

    expect(grouped).toHaveLength(7)
    expect(grouped[0].entries.map((e) => e.id)).toEqual(['h-mon'])
    expect(grouped[0].isToday).toBe(false)
    expect(grouped[0].isFuture).toBe(false)

    expect(grouped[2].dateISO).toBe('2026-12-09')
    expect(grouped[2].isToday).toBe(true)
    expect(grouped[2].isFuture).toBe(false)
    expect(grouped[2].entries.map((e) => e.id)).toEqual(['h-wed-1', 'h-wed-2'])

    expect(grouped[3].dateISO).toBe('2026-12-10')
    expect(grouped[3].isToday).toBe(false)
    expect(grouped[3].isFuture).toBe(true)
    expect(grouped[3].entries).toEqual([])
  })
})

describe('getDaysSinceWorn & formatLastWornBadge', () => {
  const ref = new Date(2026, 11, 9, 18, 0, 0)

  it('calcula dias decorridos corretamente e retorna null para datas futuras ou inválidas', () => {
    expect(getDaysSinceWorn('2026-12-09', ref)).toBe(0)
    expect(getDaysSinceWorn('2026-12-08', ref)).toBe(1)
    expect(getDaysSinceWorn('2026-12-02', ref)).toBe(7)
    expect(getDaysSinceWorn('2026-12-10', ref)).toBeNull()
    expect(getDaysSinceWorn(null, ref)).toBeNull()
  })

  it('formata badge de uso recente dentro da janela de 7 dias', () => {
    expect(formatLastWornBadge('2026-12-09', ref)).toBe('Usado hoje')
    expect(formatLastWornBadge('2026-12-08', ref)).toBe('Usado há 1 dia')
    expect(formatLastWornBadge('2026-12-06', ref)).toBe('Usado há 3 dias')
    expect(formatLastWornBadge('2026-12-02', ref)).toBe('Usado há 7 dias')
    expect(formatLastWornBadge('2026-12-01', ref)).toBeNull()
    expect(formatLastWornBadge('2026-12-10', ref)).toBeNull()
  })
})

describe('getOutfitUsageSummary & buildOutfitUsageMap', () => {
  const ref = new Date(2026, 11, 9, 18, 0, 0)

  it('consolida uso de hoje, último uso recente e contagem total por outfit', () => {
    const history: OutfitHistory[] = [
      makeHistory({ id: '1', outfit_id: 'o-1', worn_at: '2026-12-05' }),
      makeHistory({ id: '2', outfit_id: 'o-1', worn_at: '2026-12-09' }),
      makeHistory({ id: '3', outfit_id: 'o-2', worn_at: '2026-12-06' }),
      makeHistory({ id: '4', outfit_id: null, worn_at: '2026-12-08' }),
    ]

    const summary1 = getOutfitUsageSummary(history, 'o-1', ref)
    expect(summary1.wornTodayEntry?.id).toBe('2')
    expect(summary1.latestWornAt).toBe('2026-12-09')
    expect(summary1.recentBadge).toBe('Usado hoje')
    expect(summary1.totalCount).toBe(2)

    const map = buildOutfitUsageMap(history, ref)
    expect(map['o-1']).toEqual(summary1)
    expect(map['o-2']).toEqual({
      wornTodayEntry: null,
      latestWornAt: '2026-12-06',
      recentBadge: 'Usado há 3 dias',
      totalCount: 1,
    })
    expect(map['o-missing']).toBeUndefined()
  })
})
