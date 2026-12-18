import { CATEGORY_GROUPS, type GroupKey } from '@/config/piece-options'
import type { AnchorPiece } from '@/lib/anchor-pieces'

export const OCCASION_FILTERS = [
  'Trabalho',
  'Casual',
  'Date / Noite',
  'Evento',
] as const

export type MiaOccasionFilter = (typeof OCCASION_FILTERS)[number]

export type MiaQuickActionKey = 'today' | 'buy' | 'tip'

export interface MiaQuickActionConfig {
  key: MiaQuickActionKey
  label: string
  message: string
  includeAnchors: boolean
  includeOccasion: boolean
}

export interface PickerClosetPiece {
  id: string
  name: string
  category: string
  color?: string | null
  color_secondary?: string | null
  brand?: string | null
  photo_url?: string | null
}

export interface MiaWeatherState {
  temp: number
  desc: string
  icon: string
  city?: string | null
  lat?: number | null
  lon?: number | null
  source?: 'auto' | 'city' | 'manual'
}

export interface ManualWeatherConditionOption {
  id: string
  label: string
  icon: string
  desc: string
}

export const MANUAL_WEATHER_CONDITIONS: readonly ManualWeatherConditionOption[] = [
  { id: 'Ensolarado', label: 'Ensolarado', icon: '☀️', desc: 'Ensolarado' },
  { id: 'Nublado', label: 'Nublado', icon: '⛅', desc: 'Parcialmente nublado' },
  { id: 'Chuva', label: 'Chuva', icon: '🌧️', desc: 'Chuva' },
  { id: 'Frio', label: 'Frio', icon: '❄️', desc: 'Frio' },
  { id: 'Vento', label: 'Fresco / Vento', icon: '💨', desc: 'Fresco com vento' },
]

export const MIA_WEATHER_OVERRIDE_STORAGE_KEY = 'mia_weather_override'
export const MIN_MANUAL_TEMP_C = -20
export const MAX_MANUAL_TEMP_C = 50

/**
 * Normaliza texto para buscas insensíveis a maiúsculas e acentos.
 */
export function normalizeSearchText(value?: string | null): string {
  if (!value) return ''
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

/**
 * Ações gerais de compra e dica de moda não devem enviar anchorPieces
 * para não enviesar respostas amplas sobre o guarda-roupa.
 */
export function shouldSendAnchorPieces(actionKey?: MiaQuickActionKey | null): boolean {
  return actionKey !== 'buy' && actionKey !== 'tip'
}

/**
 * Define se a ação rápida deve herdar a ocasião selecionada pelo usuário.
 */
export function shouldSendOccasionFilter(actionKey?: MiaQuickActionKey | null): boolean {
  return actionKey !== 'buy' && actionKey !== 'tip'
}

/**
 * Monta o rótulo explícito do CTA principal indicando ocasião e quantidade de âncoras ativas.
 */
export function buildTodayQuickActionLabel(
  anchorCount: number,
  occasion?: MiaOccasionFilter | null
): string {
  const base = occasion ? `🌤 Look ${occasion}` : '🌤 Outfit de hoje'
  if (anchorCount === 1) return `${base} (com 1 âncora)`
  if (anchorCount >= 2) return `${base} (com 2 âncoras)`
  return base
}

/**
 * Constrói a mensagem natural enviada para a Mia a partir de uma ação rápida.
 */
export function buildQuickActionMessage(
  actionKey: MiaQuickActionKey,
  occasion?: MiaOccasionFilter | null
): string {
  if (actionKey === 'buy') {
    return 'O que está faltando no meu closet?'
  }
  if (actionKey === 'tip') {
    return 'Me dá uma dica de moda para o meu estilo'
  }
  if (occasion) {
    return `Me monta um look para ${occasion}`
  }
  return 'Me monta um outfit para hoje'
}

/**
 * Monta o payload de envio para POST /api/mia/chat respeitando o isolamento de âncoras e ocasião.
 */
export function buildMiaChatRequestPayload(params: {
  message: string
  history: Array<{ role: 'user' | 'assistant'; content: string }>
  weather: { temp: number; desc: string; icon?: string; city?: string | null } | null
  weatherContext: string | null
  anchorPieces: AnchorPiece[]
  occasion?: MiaOccasionFilter | null
  includeAnchors?: boolean
  includeOccasion?: boolean
}) {
  const includeAnchors = params.includeAnchors ?? true
  const includeOccasion = params.includeOccasion ?? true

  return {
    message: params.message.trim(),
    history: params.history,
    weather: params.weather
      ? {
          temp: params.weather.temp,
          desc: params.weather.desc,
          ...(params.weather.city ? { city: params.weather.city } : {}),
        }
      : null,
    weatherContext: params.weatherContext,
    ...(includeAnchors && params.anchorPieces.length > 0
      ? { anchorPieces: params.anchorPieces }
      : {}),
    ...(includeOccasion && params.occasion ? { occasion: params.occasion } : {}),
  }
}

/**
 * Filtra peças do closet no seletor de âncoras por grupo de categoria, categoria exata e busca por nome/cor/marca.
 */
export function filterClosetPiecesForPicker(
  pieces: PickerClosetPiece[],
  filters: {
    query?: string
    group?: GroupKey
    category?: string | null
  }
): PickerClosetPiece[] {
  const normalizedQuery = normalizeSearchText(filters.query)
  const group = filters.group ?? 'Todos'
  const allowedGroupCategories = group === 'Todos' ? null : CATEGORY_GROUPS[group]
  const exactCategory = filters.category?.trim() || null

  return pieces.filter((piece) => {
    if (allowedGroupCategories && !allowedGroupCategories.includes(piece.category)) {
      return false
    }
    if (exactCategory && piece.category !== exactCategory) {
      return false
    }
    if (!normalizedQuery) return true

    const haystack = [
      piece.name,
      piece.color,
      piece.color_secondary,
      piece.brand,
      piece.category,
    ]
      .map((field) => normalizeSearchText(field))
      .join(' ')

    return haystack.includes(normalizedQuery)
  })
}

/**
 * Valida e normaliza a temperatura manual digitada pelo usuário (entre -20°C e 50°C).
 */
export function parseManualTempInput(rawValue: string | number): number | null {
  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue)) return null
    return Math.min(MAX_MANUAL_TEMP_C, Math.max(MIN_MANUAL_TEMP_C, Math.round(rawValue)))
  }

  const normalized = rawValue.trim().replace(',', '.')
  if (!normalized) return null
  const parsed = Number(normalized)
  if (!Number.isFinite(parsed)) return null
  return Math.min(MAX_MANUAL_TEMP_C, Math.max(MIN_MANUAL_TEMP_C, Math.round(parsed)))
}

/**
 * Cria um objeto MiaWeatherState consistente para ajuste manual de temperatura/condição.
 */
export function createManualWeatherState(params: {
  temp: number
  conditionId: string
  city?: string | null
}): MiaWeatherState {
  const condition =
    MANUAL_WEATHER_CONDITIONS.find(
      (c) => c.id.toLowerCase() === params.conditionId.trim().toLowerCase()
    ) ?? MANUAL_WEATHER_CONDITIONS[0]

  const cleanCity = params.city?.trim() || null

  return {
    temp: Math.min(MAX_MANUAL_TEMP_C, Math.max(MIN_MANUAL_TEMP_C, Math.round(params.temp))),
    desc: condition.desc,
    icon: condition.icon,
    city: cleanCity,
    lat: null,
    lon: null,
    source: 'manual',
  }
}

/**
 * Formata weatherContext textual enviado para a Mia quando o clima foi ajustado manualmente ou por cidade.
 */
export function formatCustomWeatherContext(weather: MiaWeatherState | null): string | null {
  if (!weather) return null
  if (weather.source === 'manual') {
    const locationPart = weather.city ? ` para ${weather.city}` : ''
    return `Clima definido manualmente${locationPart}: ${weather.temp}°C, ${weather.desc}`
  }
  if (weather.source === 'city' && weather.city) {
    return `Clima atual em ${weather.city}: ${weather.temp}°C, ${weather.desc}`
  }
  return null
}

function resolveSessionStorage(storage?: Storage): Storage | null {
  if (storage) return storage
  if (typeof window === 'undefined') return null
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function readWeatherOverride(storage?: Storage): MiaWeatherState | null {
  const target = resolveSessionStorage(storage)
  if (!target) return null
  try {
    const raw = target.getItem(MIA_WEATHER_OVERRIDE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<MiaWeatherState>
    if (typeof parsed.temp !== 'number' || typeof parsed.desc !== 'string') return null
    return {
      temp: Math.round(parsed.temp),
      desc: parsed.desc,
      icon: typeof parsed.icon === 'string' ? parsed.icon : '⛅',
      city: typeof parsed.city === 'string' ? parsed.city : null,
      lat: typeof parsed.lat === 'number' ? parsed.lat : null,
      lon: typeof parsed.lon === 'number' ? parsed.lon : null,
      source: parsed.source === 'city' ? 'city' : 'manual',
    }
  } catch {
    return null
  }
}

export function writeWeatherOverride(
  weather: MiaWeatherState | null,
  storage?: Storage
): void {
  const target = resolveSessionStorage(storage)
  if (!target) return
  try {
    if (!weather) {
      target.removeItem(MIA_WEATHER_OVERRIDE_STORAGE_KEY)
      return
    }
    target.setItem(MIA_WEATHER_OVERRIDE_STORAGE_KEY, JSON.stringify(weather))
  } catch {}
}
