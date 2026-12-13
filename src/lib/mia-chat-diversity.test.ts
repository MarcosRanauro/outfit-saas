import { describe, expect, it } from 'vitest'
import {
  appendSuggestedPieceIdsToHistoryContent,
  buildRecentUsageBlock,
  buildShuffledClosetContext,
  formatClosetPieceLine,
  MAX_HISTORY_CHARS,
  shuffleArray,
  type ClosetPieceForPrompt,
} from '@/lib/mia-chat-diversity'

describe('shuffleArray', () => {
  it('preserva todos os elementos sem mutar o array original', () => {
    const original = [1, 2, 3, 4, 5]
    const shuffled = shuffleArray(original, () => 0.25)

    expect(original).toEqual([1, 2, 3, 4, 5])
    expect(shuffled).toHaveLength(original.length)
    expect(new Set(shuffled)).toEqual(new Set(original))
    expect(shuffled).not.toEqual(original)
  })
})

describe('formatClosetPieceLine', () => {
  it('inclui color_secondary, description truncada em 120 chars e notes truncada em 80 chars', () => {
    const longDesc = 'A'.repeat(140)
    const longNotes = 'N'.repeat(100)
    const line = formatClosetPieceLine({
      id: 'p1',
      name: 'Camisa Listrada',
      color: 'Azul',
      color_secondary: 'Branco',
      brand: 'Zara',
      fit: 'Regular',
      style_type: 'Casual',
      season: 'Verão',
      description: `  ${longDesc}  `,
      notes: `  ${longNotes}\ncom quebra `,
    })

    expect(line).toContain('[ID: p1] Camisa Listrada — Azul / Branco (Zara)')
    expect(line).toContain(`| Desc: ${'A'.repeat(119)}…`)
    expect(line).toContain(`| Notas: ${'N'.repeat(79)}…`)
  })

  it('funciona quando há apenas color_secondary sem color principal', () => {
    const line = formatClosetPieceLine({
      id: 'p2',
      name: 'Lenço Estampado',
      color: null,
      color_secondary: 'Terracota',
    })

    expect(line).toBe('  · [ID: p2] Lenço Estampado — Terracota')
  })
})

describe('buildShuffledClosetContext', () => {
  const samplePieces: ClosetPieceForPrompt[] = [
    { id: '1', name: 'Camisa Branca', category: 'Blusas', color: 'Branco' },
    { id: '2', name: 'Regata Preta', category: 'Blusas', color: 'Preto' },
    { id: '3', name: 'Calça Jeans', category: 'Calças', color: 'Azul' },
    { id: '4', name: 'Tênis Branco', category: 'Calçados', color: 'Branco' },
  ]

  it('retorna string vazia quando o closet está vazio', () => {
    expect(buildShuffledClosetContext([])).toBe('')
  })

  it('embaralha categorias e peças preservando 100% dos itens e sem mutar a entrada', () => {
    const snapshot = structuredClone(samplePieces)
    let call = 0
    const sequence = [0.1, 0.7, 0.2, 0.9, 0.3]
    const deterministicRandom = () => sequence[call++ % sequence.length]

    const context = buildShuffledClosetContext(samplePieces, deterministicRandom)

    expect(samplePieces).toEqual(snapshot)
    expect(context).toContain('BLUSAS:')
    expect(context).toContain('CALÇAS:')
    expect(context).toContain('CALÇADOS:')
    for (const piece of samplePieces) {
      expect(context).toContain(`[ID: ${piece.id}] ${piece.name}`)
    }
  })
})

describe('buildRecentUsageBlock', () => {
  const pieces: ClosetPieceForPrompt[] = [
    { id: 'p1', name: 'Camisa Linho' },
    { id: 'p2', name: 'Calça Bege' },
    { id: 'p3', name: 'Tênis Branco' },
    { id: 'p4', name: 'Jaqueta Jeans' },
  ]

  it('retorna vazio quando não há outfits salvos nem histórico de uso', () => {
    expect(buildRecentUsageBlock({ pieces, savedOutfits: [], outfitHistory: [] })).toBe('')
  })

  it('monta bloco anti-repetição com usados recentemente, salvos e peças mais repetidas', () => {
    const block = buildRecentUsageBlock({
      pieces,
      savedOutfits: [
        { id: 'o1', name: 'Look Escritório', pieces: ['p1', 'p2', 'p3'] },
        { id: 'o2', name: 'Look Fim de Semana', pieces: ['p1', 'p4', 'p3'] },
      ],
      outfitHistory: [
        {
          id: 'h1',
          outfit_id: 'o1',
          worn_at: '2026-12-10',
          occasion: 'Trabalho',
          outfits: { id: 'o1', name: 'Look Escritório', pieces: ['p1', 'p2', 'p3'] },
        },
      ],
    })

    expect(block).toContain('COMBINAÇÕES JÁ SALVAS OU USADAS RECENTEMENTE')
    expect(block).toContain('Uso em 2026-12-10: Look Escritório (Trabalho)')
    expect(block).toContain('Look salvo "Look Escritório"')
    expect(block).toContain('Look salvo "Look Fim de Semana"')
    expect(block).toContain('Peças mais repetidas recentemente (dê descanso a elas):')
    expect(block).toContain('Camisa Linho [p1] (3x)')
    expect(block).toContain('Tênis Branco [p3] (3x)')
  })
})

describe('appendSuggestedPieceIdsToHistoryContent', () => {
  it('mantém o conteúdo original quando não há outfits', () => {
    expect(appendSuggestedPieceIdsToHistoryContent('Oi!', null)).toBe('Oi!')
    expect(appendSuggestedPieceIdsToHistoryContent('Oi!', [])).toBe('Oi!')
  })

  it('anexa IDs únicos sugeridos sem duplicar', () => {
    const result = appendSuggestedPieceIdsToHistoryContent('Aqui estão seus looks!', [
      { piece_ids: ['p1', 'p2'], pieces: [{ id: 'p1', }, { id: 'p2' }] },
      { piece_ids: ['p2', 'p3'] },
    ])

    expect(result).toBe(
      'Aqui estão seus looks!\n[Peças já sugeridas nesta resposta: p1, p2, p3]'
    )
  })

  it('apara o conteúdo antes de anexar o sufixo para respeitar o limite de 4000 chars sem cortar os IDs', () => {
    const longContent = 'L'.repeat(4000)
    const result = appendSuggestedPieceIdsToHistoryContent(longContent, [
      { piece_ids: ['p1', 'p2', 'p3'] },
    ])

    const expectedSuffix = '\n[Peças já sugeridas nesta resposta: p1, p2, p3]'
    expect(result.length).toBeLessThanOrEqual(MAX_HISTORY_CHARS)
    expect(result.endsWith(expectedSuffix)).toBe(true)
    expect(result).toContain('…\n[Peças já sugeridas nesta resposta: p1, p2, p3]')
  })
})
