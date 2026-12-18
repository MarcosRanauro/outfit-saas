import { describe, expect, it } from 'vitest'
import {
  buildMiaChatRequestPayload,
  buildQuickActionMessage,
  buildTodayQuickActionLabel,
  createManualWeatherState,
  filterClosetPiecesForPicker,
  formatCustomWeatherContext,
  parseManualTempInput,
  readWeatherOverride,
  shouldSendAnchorPieces,
  shouldSendOccasionFilter,
  writeWeatherOverride,
  type PickerClosetPiece,
} from '@/lib/mia-filters'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
  }
}

const PIECES: PickerClosetPiece[] = [
  {
    id: 'p1',
    name: 'Camisa Linho Branca',
    category: 'Camisa',
    color: 'Branco',
    brand: 'Reserva',
  },
  {
    id: 'p2',
    name: 'Calça Alfaiataria Marinho',
    category: 'Calça',
    color: 'Azul marinho',
    color_secondary: 'Preto',
    brand: 'Zara',
  },
  {
    id: 'p3',
    name: 'Tênis Couro Minimalista',
    category: 'Tênis',
    color: 'Off-white',
    brand: 'Veja',
  },
  {
    id: 'p4',
    name: 'Bolsa Tote Caramelo',
    category: 'Bolsa',
    color: 'Caramelo',
    brand: 'Arezzo',
  },
]

describe('mia-filters', () => {
  describe('isolamento de âncoras e ocasião nas ações rápidas', () => {
    it('não envia anchorPieces nem ocasião para compras ou dica de moda', () => {
      expect(shouldSendAnchorPieces('buy')).toBe(false)
      expect(shouldSendAnchorPieces('tip')).toBe(false)
      expect(shouldSendAnchorPieces('today')).toBe(true)
      expect(shouldSendOccasionFilter('buy')).toBe(false)
      expect(shouldSendOccasionFilter('tip')).toBe(false)
      expect(shouldSendOccasionFilter('today')).toBe(true)

      const buyPayload = buildMiaChatRequestPayload({
        message: buildQuickActionMessage('buy', 'Trabalho'),
        history: [],
        weather: { temp: 24, desc: 'Céu limpo' },
        weatherContext: null,
        anchorPieces: [{ id: 'p1', name: 'Camisa', category: 'Camisa' }],
        occasion: 'Trabalho',
        includeAnchors: shouldSendAnchorPieces('buy'),
        includeOccasion: shouldSendOccasionFilter('buy'),
      })

      expect(buyPayload).not.toHaveProperty('anchorPieces')
      expect(buyPayload).not.toHaveProperty('occasion')
      expect(buyPayload.message).toBe('O que está faltando no meu closet?')
    })

    it('envia anchorPieces e ocasião para ações de look quando selecionados', () => {
      const lookPayload = buildMiaChatRequestPayload({
        message: buildQuickActionMessage('today', 'Date / Noite'),
        history: [],
        weather: { temp: 19, desc: 'Frio', city: 'Campos do Jordão' },
        weatherContext: 'Clima definido manualmente para Campos do Jordão: 19°C, Frio',
        anchorPieces: [
          { id: 'p1', name: 'Camisa', category: 'Camisa' },
          { id: 'p3', name: 'Tênis', category: 'Tênis' },
        ],
        occasion: 'Date / Noite',
        includeAnchors: shouldSendAnchorPieces('today'),
        includeOccasion: shouldSendOccasionFilter('today'),
      })

      expect(lookPayload.anchorPieces).toHaveLength(2)
      expect(lookPayload.occasion).toBe('Date / Noite')
      expect(lookPayload.weatherContext).toContain('Campos do Jordão')
      expect(lookPayload.message).toBe('Me monta um look para Date / Noite')
    })

    it('gera rótulos claros indicando quantidade de âncoras e ocasião ativa', () => {
      expect(buildTodayQuickActionLabel(0, null)).toBe('🌤 Outfit de hoje')
      expect(buildTodayQuickActionLabel(1, null)).toBe('🌤 Outfit de hoje (com 1 âncora)')
      expect(buildTodayQuickActionLabel(2, null)).toBe('🌤 Outfit de hoje (com 2 âncoras)')
      expect(buildTodayQuickActionLabel(2, 'Trabalho')).toBe(
        '🌤 Look Trabalho (com 2 âncoras)'
      )
    })
  })

  describe('filterClosetPiecesForPicker', () => {
    it('filtra por busca sem diferenciar acentos ou maiúsculas em nome e cor', () => {
      expect(filterClosetPiecesForPicker(PIECES, { query: 'calca' }).map((p) => p.id)).toEqual([
        'p2',
      ])
      expect(
        filterClosetPiecesForPicker(PIECES, { query: 'caramelo' }).map((p) => p.id)
      ).toEqual(['p4'])
      expect(filterClosetPiecesForPicker(PIECES, { query: 'tenis' }).map((p) => p.id)).toEqual([
        'p3',
      ])
    })

    it('filtra por grupo de categoria e categoria específica', () => {
      expect(
        filterClosetPiecesForPicker(PIECES, { group: 'Roupas' }).map((p) => p.id)
      ).toEqual(['p1', 'p2'])
      expect(
        filterClosetPiecesForPicker(PIECES, { group: 'Calçados' }).map((p) => p.id)
      ).toEqual(['p3'])
      expect(
        filterClosetPiecesForPicker(PIECES, { group: 'Acessórios' }).map((p) => p.id)
      ).toEqual(['p4'])
      expect(
        filterClosetPiecesForPicker(PIECES, { group: 'Roupas', category: 'Calça' }).map(
          (p) => p.id
        )
      ).toEqual(['p2'])
    })
  })

  describe('clima manual e persistência em sessão', () => {
    it('valida e limita temperatura manual entre -20 e 50 °C', () => {
      expect(parseManualTempInput('')).toBeNull()
      expect(parseManualTempInput('abc')).toBeNull()
      expect(parseManualTempInput('18.6')).toBe(19)
      expect(parseManualTempInput('14,2')).toBe(14)
      expect(parseManualTempInput('-40')).toBe(-20)
      expect(parseManualTempInput('80')).toBe(50)
    })

    it('cria estado de clima manual e formata weatherContext corretamente', () => {
      const manual = createManualWeatherState({
        temp: 11,
        conditionId: 'Frio',
        city: 'Gramado',
      })
      expect(manual).toEqual({
        temp: 11,
        desc: 'Frio',
        icon: '❄️',
        city: 'Gramado',
        lat: null,
        lon: null,
        source: 'manual',
      })
      expect(formatCustomWeatherContext(manual)).toBe(
        'Clima definido manualmente para Gramado: 11°C, Frio'
      )

      expect(
        formatCustomWeatherContext({
          temp: 17,
          desc: 'Parcialmente nublado',
          icon: '⛅',
          city: 'Lisboa',
          source: 'city',
        })
      ).toBe('Clima atual em Lisboa: 17°C, Parcialmente nublado')
    })

    it('persiste e limpa weather override no storage', () => {
      const storage = createMemoryStorage()
      const manual = createManualWeatherState({
        temp: 28,
        conditionId: 'Ensolarado',
        city: 'Salvador',
      })
      writeWeatherOverride(manual, storage)
      expect(readWeatherOverride(storage)).toEqual(manual)

      writeWeatherOverride(null, storage)
      expect(readWeatherOverride(storage)).toBeNull()
    })
  })
})
