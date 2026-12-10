import { describe, expect, it } from 'vitest'
import {
  extractMiaOutfitsFromResponse,
  normalizeLookTags,
  parseInlineBold,
  parseMiaMessageBlocks,
} from '@/lib/mia-chat-format'

describe('parseInlineBold', () => {
  it('interpreta negrito simples e múltiplos negritos na mesma linha', () => {
    expect(parseInlineBold('**Look 1 — Casual Elegante** com **calça de linho**')).toEqual([
      { type: 'bold', text: 'Look 1 — Casual Elegante' },
      { type: 'text', text: ' com ' },
      { type: 'bold', text: 'calça de linho' },
    ])
  })

  it('remove asteriscos duplos soltos sem fechamento ou vazios', () => {
    expect(parseInlineBold('Texto com **** vazio e **negrito aberto')).toEqual([
      { type: 'text', text: 'Texto com  vazio e negrito aberto' },
    ])
  })

  it('mantém texto puro intacto', () => {
    expect(parseInlineBold('Sem marcação nenhuma aqui.')).toEqual([
      { type: 'text', text: 'Sem marcação nenhuma aqui.' },
    ])
  })
})

describe('parseMiaMessageBlocks', () => {
  it('agrupa parágrafos, quebras internas, headings e separadores --- sem duplicatas', () => {
    const input = `
---
### Look 1 — Brisa Carioca
**Base:** Camisa branca
**Complemento:** Calça bege

---
---
Look 2 para fechar o dia.
---
`
    expect(parseMiaMessageBlocks(input)).toEqual([
      {
        type: 'heading',
        segments: [{ type: 'text', text: 'Look 1 — Brisa Carioca' }],
      },
      {
        type: 'paragraph',
        lines: [
          [
            { type: 'bold', text: 'Base:' },
            { type: 'text', text: ' Camisa branca' },
          ],
          [
            { type: 'bold', text: 'Complemento:' },
            { type: 'text', text: ' Calça bege' },
          ],
        ],
      },
      { type: 'divider' },
      {
        type: 'paragraph',
        lines: [[{ type: 'text', text: 'Look 2 para fechar o dia.' }]],
      },
    ])
  })
})

describe('normalizeLookTags', () => {
  it('remove duplicatas case-insensitive, inclui occasion e respeita maxTags', () => {
    expect(
      normalizeLookTags([' Casual ', 'chic', 'CASUAL', ''], 'Chic', 4)
    ).toEqual(['Casual', 'chic'])

    expect(
      normalizeLookTags(['minimalista', 'urbano', 'leve', 'verão'], 'Trabalho', 4)
    ).toEqual(['minimalista', 'urbano', 'leve', 'verão'])

    expect(normalizeLookTags(['minimalista'], 'Trabalho', 4)).toEqual([
      'minimalista',
      'Trabalho',
    ])
  })

  it('lida com entradas nulas ou vazias', () => {
    expect(normalizeLookTags(null, null)).toEqual([])
  })
})

describe('extractMiaOutfitsFromResponse', () => {
  const closet = [
    { id: 'p1', name: 'Camisa Linho', category: 'Blusas' },
    { id: 'p2', name: 'Calça Alfaiataria', category: 'Calças' },
    { id: 'p3', name: 'Tênis Branco', category: 'Calçados' },
    { id: 'p4', name: 'Bolsa Caramelo', category: 'Acessórios' },
  ]

  it('extrai 1, 2 ou 3 looks preservando a ordem das peças e removendo duplicadas/inexistentes', () => {
    const response = `Sugeri **3 opções** incríveis pra você!

[MIA_OUTFITS]
{"outfits": [
  {
    "name": "Look 1",
    "subtitle": "Leve e arrumado",
    "style_tags": ["casual"],
    "piece_ids": ["p3", "p1", "p3", "inexistente", "p2"],
    "why": "Equilibra conforto e corte",
    "period": "dia",
    "occasion": "Trabalho"
  },
  {
    "name": "Look 2",
    "piece_ids": ["p1", "p4"]
  },
  {
    "name": "Look 3",
    "piece_ids": ["p2", "p3"]
  }
]}
[/MIA_OUTFITS]`

    const result = extractMiaOutfitsFromResponse(response, closet, 3)
    expect(result.cleanText).toBe('Sugeri **3 opções** incríveis pra você!')
    expect(result.outfits).toHaveLength(3)
    expect(result.outfits?.[0].pieces.map((p) => p.id)).toEqual(['p3', 'p1', 'p2'])
    expect(result.outfits?.[0].piece_ids).toEqual(['p3', 'p1', 'p2'])
    expect(result.outfits?.[0].occasion).toBe('Trabalho')
    expect(result.outfits?.[1].pieces.map((p) => p.id)).toEqual(['p1', 'p4'])
    expect(result.outfits?.[2].pieces.map((p) => p.id)).toEqual(['p2', 'p3'])
  })

  it('mescla múltiplos blocos [MIA_OUTFITS] e limita em até maxOutfits', () => {
    const response = `Veja os looks:
[MIA_OUTFITS]{"outfits":[{"name":"A","piece_ids":["p1"]},{"name":"B","piece_ids":["p2"]}]}[/MIA_OUTFITS]
[MIA_OUTFITS]{"outfits":[{"name":"C","piece_ids":["p3"]},{"name":"D","piece_ids":["p4"]}]}[/MIA_OUTFITS]`

    const result = extractMiaOutfitsFromResponse(response, closet, 3)
    expect(result.cleanText).toBe('Veja os looks:')
    expect(result.outfits?.map((o) => o.name)).toEqual(['A', 'B', 'C'])
  })

  it('retorna outfits null e preserva texto bruto se JSON falhar na validação Zod', () => {
    const invalid = 'Texto\n[MIA_OUTFITS]{"outfits":[]}[/MIA_OUTFITS]'
    const result = extractMiaOutfitsFromResponse(invalid, closet, 3)
    expect(result.outfits).toBeNull()
    expect(result.cleanText).toBe(invalid)
  })
})
