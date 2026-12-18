import { describe, expect, it } from 'vitest'
import { miaChatBodySchema, MAX_MESSAGE_CHARS } from '@/lib/api-schemas'

describe('miaChatBodySchema', () => {
  it('rejeita mensagem acima do limite', () => {
    const r = miaChatBodySchema.safeParse({ message: 'a'.repeat(MAX_MESSAGE_CHARS + 1) })
    expect(r.success).toBe(false)
  })

  it('aceita mensagem no limite', () => {
    const r = miaChatBodySchema.safeParse({ message: 'a'.repeat(MAX_MESSAGE_CHARS) })
    expect(r.success).toBe(true)
  })

  it('apara histórico longo: últimas 20, começando pelo usuário, conteúdo ≤ 4000', () => {
    const history = Array.from({ length: 51 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: 'x'.repeat(5000),
    }))
    const r = miaChatBodySchema.parse({ message: 'oi', history })
    expect(r.history.length).toBeLessThanOrEqual(20)
    expect(r.history[0].role).toBe('user')
    expect(r.history.every((m) => m.content.length === 4000)).toBe(true)
  })

  it('histórico só de assistente vira vazio', () => {
    const r = miaChatBodySchema.parse({ message: 'oi', history: [{ role: 'assistant', content: 'a' }] })
    expect(r.history).toEqual([])
  })

  it('aceita anchorPiece omitido (undefined)', () => {
    const r = miaChatBodySchema.safeParse({ message: 'oi' })
    expect(r.success).toBe(true)
    if (r.success) {
      expect(r.data.anchorPiece).toBeUndefined()
    }
  })

  it('aceita anchorPiece null', () => {
    const r = miaChatBodySchema.safeParse({ message: 'oi', anchorPiece: null })
    expect(r.success).toBe(true)
    if (r.success) {
      expect(r.data.anchorPiece).toBeNull()
    }
  })

  it('aceita anchorPiece preenchido com objeto válido', () => {
    const anchorPiece = {
      id: 'piece-1',
      name: 'Camisa Branca',
      category: 'Tops',
      color: 'Branco',
      brand: null,
      photo_url: 'https://example.com/camisa.jpg',
    }
    const r = miaChatBodySchema.safeParse({ message: 'oi', anchorPiece })
    expect(r.success).toBe(true)
    if (r.success) {
      expect(r.data.anchorPiece).toEqual(anchorPiece)
    }
  })

  it('aceita anchorPiece apenas com id', () => {
    const r = miaChatBodySchema.safeParse({
      message: 'oi',
      anchorPiece: { id: 'e50f2441-4f73-449a-82e0-001a82b61961' },
    })
    expect(r.success).toBe(true)
    if (r.success) {
      expect(r.data.anchorPiece).toEqual({ id: 'e50f2441-4f73-449a-82e0-001a82b61961' })
    }
  })

  it('rejeita anchorPiece vazio ou com id vazio', () => {
    expect(miaChatBodySchema.safeParse({ message: 'oi', anchorPiece: {} }).success).toBe(false)
    expect(miaChatBodySchema.safeParse({ message: 'oi', anchorPiece: { id: '' } }).success).toBe(false)
  })

  it('converte anchorPiece legado em [anchorPiece] quando anchorPieces não é enviado', () => {
    const r = miaChatBodySchema.safeParse({
      message: 'oi',
      anchorPiece: { id: 'piece-1', name: 'Camisa Branca', category: 'Camisa' },
    })
    expect(r.success).toBe(true)
    if (r.success) {
      expect(r.data.anchorPieces).toEqual([
        { id: 'piece-1', name: 'Camisa Branca', category: 'Camisa' },
      ])
    }
  })

  it('aceita anchorPieces com 0, 1 ou 2 itens', () => {
    expect(miaChatBodySchema.safeParse({ message: 'oi', anchorPieces: [] }).success).toBe(true)
    expect(miaChatBodySchema.safeParse({ message: 'oi', anchorPieces: [{ id: 'p1' }] }).success).toBe(true)

    const r2 = miaChatBodySchema.safeParse({
      message: 'oi',
      anchorPieces: [{ id: 'p1' }, { id: 'p2', name: 'Tênis' }],
    })
    expect(r2.success).toBe(true)
    if (r2.success) {
      expect(r2.data.anchorPieces).toHaveLength(2)
    }
  })

  it('rejeita anchorPieces com 3 ou mais itens', () => {
    const r = miaChatBodySchema.safeParse({
      message: 'oi',
      anchorPieces: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }],
    })
    expect(r.success).toBe(false)
  })

  it('aceita occasion e weather com city opcionais', () => {
    const r = miaChatBodySchema.safeParse({
      message: 'oi',
      occasion: 'Date / Noite',
      weather: { temp: 16, desc: 'Frio', city: 'Campos do Jordão' },
      weatherContext: 'Clima definido manualmente para Campos do Jordão: 16°C, Frio',
    })
    expect(r.success).toBe(true)
    if (r.success) {
      expect(r.data.occasion).toBe('Date / Noite')
      expect(r.data.weather?.city).toBe('Campos do Jordão')
    }
  })
})
