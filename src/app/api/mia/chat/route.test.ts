import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUserMock = vi.fn()
const fromMock = vi.fn()
const checkRateLimitMock = vi.fn()
const incrementUsageMock = vi.fn()
const messagesCreateMock = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: getUserMock },
    from: fromMock,
  }),
}))

vi.mock('@/lib/rate-limit', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/rate-limit')>()
  return {
    ...actual,
    checkRateLimit: (...args: unknown[]) => checkRateLimitMock(...args),
    incrementUsage: (...args: unknown[]) => incrementUsageMock(...args),
  }
})

vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: {
      create: (...args: unknown[]) => messagesCreateMock(...args),
    },
  })),
}))

import { POST } from './route'

function createChatRequest(body: Record<string, unknown> | string = { message: 'O que vestir hoje?' }) {
  return new Request('http://localhost/api/mia/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

const SAMPLE_PIECES = [
  {
    id: 'p1',
    name: 'Camisa Linho Branca',
    category: 'Camisa',
    color: 'Branco',
    color_secondary: null,
    brand: 'Reserva',
    fit: 'Regular',
    style_type: 'Clássico',
    season: 'Verão',
    photo_url: 'https://proj.supabase.co/storage/v1/object/public/pieces/u1/p1.jpg',
    description: 'Camisa de linho leve',
    notes: null,
  },
  {
    id: 'p2',
    name: 'Calça Alfaiataria Marinho',
    category: 'Calça',
    color: 'Azul marinho',
    color_secondary: null,
    brand: 'Zara',
    fit: 'Slim',
    style_type: 'Elegante',
    season: 'Todas',
    photo_url: 'https://proj.supabase.co/storage/v1/object/public/pieces/u1/p2.jpg',
    description: 'Calça reta de alfaiataria',
    notes: null,
  },
  {
    id: 'p3',
    name: 'Tênis Couro Branco',
    category: 'Tênis',
    color: 'Branco',
    color_secondary: null,
    brand: 'Veja',
    fit: null,
    style_type: 'Casual',
    season: 'Todas',
    photo_url: 'https://proj.supabase.co/storage/v1/object/public/pieces/u1/p3.jpg',
    description: 'Tênis minimalista de couro',
    notes: null,
  },
]

function setupSupabaseTables(options?: {
  pieces?: typeof SAMPLE_PIECES
  profile?: Record<string, unknown> | null
  outfitHistory?: Array<Record<string, unknown>>
  savedOutfits?: Array<Record<string, unknown>>
}) {
  const pieces = options?.pieces ?? SAMPLE_PIECES
  const profile = options?.profile ?? {
    name: 'Marcos',
    style: 'Clássico',
    height: 178,
    weight: 74,
  }
  const outfitHistory = options?.outfitHistory ?? [
    {
      id: 'hist-1',
      outfit_id: 'out-1',
      worn_at: '2026-12-15',
      occasion: 'Trabalho',
      outfits: { id: 'out-1', name: 'Look Escritório', pieces: ['p1', 'p2'] },
    },
  ]
  const savedOutfits = options?.savedOutfits ?? [
    { id: 'out-1', name: 'Look Escritório', pieces: ['p1', 'p2'] },
  ]

  fromMock.mockImplementation((table: string) => {
    if (table === 'pieces') {
      return {
        select: () => ({
          eq: () => Promise.resolve({ data: pieces, error: null }),
        }),
      }
    }
    if (table === 'profiles') {
      return {
        select: () => ({
          eq: () => ({
            single: () => Promise.resolve({ data: profile, error: null }),
          }),
        }),
      }
    }
    if (table === 'outfit_history') {
      return {
        select: () => ({
          eq: () => ({
            gte: () => ({
              order: () => ({
                order: () => ({
                  limit: () => Promise.resolve({ data: outfitHistory, error: null }),
                }),
              }),
            }),
          }),
        }),
      }
    }
    if (table === 'outfits') {
      return {
        select: () => ({
          eq: () => ({
            order: () => ({
              limit: () => Promise.resolve({ data: savedOutfits, error: null }),
            }),
          }),
        }),
      }
    }
    return {}
  })
}

describe('POST /api/mia/chat', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } } })
    checkRateLimitMock.mockResolvedValue({
      allowed: true,
      plan: 'trial',
      limit: 999,
      used: 0,
    })
    incrementUsageMock.mockResolvedValue(undefined)
    setupSupabaseTables()
  })

  it('retorna 401 quando usuário não está autenticado', async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: null } })

    const res = await POST(createChatRequest())
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Não autorizado')
    expect(checkRateLimitMock).not.toHaveBeenCalled()
    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('retorna 403 TRIAL_EXPIRED quando checkRateLimit bloqueia por trial expirado sem chamar Anthropic', async () => {
    checkRateLimitMock.mockResolvedValueOnce({
      allowed: false,
      plan: 'expired',
      limit: 0,
      used: 0,
      reason: 'trial_expired',
    })

    const res = await POST(createChatRequest())
    expect(res.status).toBe(403)
    const json = await res.json()
    expect(json.code).toBe('TRIAL_EXPIRED')
    expect(checkRateLimitMock).toHaveBeenCalledWith('u1', 'mia_chat')
    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('retorna 429 RATE_LIMITED quando checkRateLimit bloqueia por limite do plano sem chamar Anthropic', async () => {
    checkRateLimitMock.mockResolvedValueOnce({
      allowed: false,
      plan: 'free',
      limit: 10,
      used: 10,
      reason: 'rate_limited',
    })

    const res = await POST(createChatRequest())
    expect(res.status).toBe(429)
    const json = await res.json()
    expect(json.code).toBe('RATE_LIMITED')
    expect(checkRateLimitMock).toHaveBeenCalledWith('u1', 'mia_chat')
    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('retorna 400 quando o body falha na validação do miaChatBodySchema', async () => {
    const emptyMessageRes = await POST(createChatRequest({ message: '' }))
    expect(emptyMessageRes.status).toBe(400)
    expect((await emptyMessageRes.json()).error).toBe('Requisição inválida')

    const tooLongMessageRes = await POST(createChatRequest({ message: 'a'.repeat(2001) }))
    expect(tooLongMessageRes.status).toBe(400)

    const invalidJsonRes = await POST(createChatRequest('{invalid-json'))
    expect(invalidJsonRes.status).toBe(400)

    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('consulta Supabase em paralelo, extrai [MIA_OUTFITS] e [MIA_WISHLIST] sem vazar tags, enriquece anchorPiece e chama incrementUsage após sucesso', async () => {
    messagesCreateMock.mockResolvedValueOnce({
      content: [
        {
          type: 'text',
          text: `Que combinação incrível! Confia em mim, essa dupla com a camisa branca vai arrasar.

[MIA_OUTFITS]
{"outfits": [
  {
    "name": "Casual Sofisticado",
    "subtitle": "Linho leve com alfaiataria",
    "style_tags": ["Clássico", "Smart Casual"],
    "piece_ids": ["p1", "p2", "p3"],
    "why": "O branco ilumina o marinho.",
    "period": "dia",
    "occasion": "Trabalho"
  }
]}
[/MIA_OUTFITS]

[MIA_WISHLIST]
{"suggestions": [
  {
    "category": "Cinto",
    "name": "Cinto de couro marrom",
    "color": "Marrom",
    "reason": "Fecha a silhueta com o linho",
    "priority": "high"
  }
]}
[/MIA_WISHLIST]`,
        },
      ],
    })

    const res = await POST(
      createChatRequest({
        message: 'Monte um look com minha camisa branca para trabalhar',
        weather: { temp: 25, desc: 'ensolarado' },
        anchorPiece: { id: 'p1' },
      })
    )

    expect(res.status).toBe(200)
    const json = await res.json()

    // Consulta paralela das 4 tabelas
    expect(fromMock).toHaveBeenCalledWith('pieces')
    expect(fromMock).toHaveBeenCalledWith('profiles')
    expect(fromMock).toHaveBeenCalledWith('outfit_history')
    expect(fromMock).toHaveBeenCalledWith('outfits')

    // Enriquecimento de anchorPiece a partir do closet do usuário
    const anthropicCall = messagesCreateMock.mock.calls[0][0]
    const contextMessage = anthropicCall.messages[0].content as string
    expect(contextMessage).toContain('PEÇA ÂNCORA')
    expect(contextMessage).toContain('[ID: p1] Camisa Linho Branca (Camisa, Branco)')
    expect(contextMessage).toContain('25°C, ensolarado')
    expect(contextMessage).toContain('COMBINAÇÕES JÁ SALVAS OU USADAS RECENTEMENTE')

    // Extração estruturada sem vazar tags brutas
    expect(json.message).toBe(
      'Que combinação incrível! Confia em mim, essa dupla com a camisa branca vai arrasar.'
    )
    expect(json.message).not.toContain('[MIA_OUTFITS]')
    expect(json.message).not.toContain('[/MIA_OUTFITS]')
    expect(json.message).not.toContain('[MIA_WISHLIST]')
    expect(json.message).not.toContain('[/MIA_WISHLIST]')

    expect(json.outfits).toHaveLength(1)
    expect(json.outfits[0].name).toBe('Casual Sofisticado')
    expect(json.outfits[0].piece_ids).toEqual(['p1', 'p2', 'p3'])
    expect(json.outfits[0].pieces.map((p: { id: string }) => p.id)).toEqual(['p1', 'p2', 'p3'])

    expect(json.wishlist).toHaveLength(1)
    expect(json.wishlist[0]).toMatchObject({
      category: 'Cinto',
      name: 'Cinto de couro marrom',
      priority: 'high',
    })

    // incrementUsage chamado apenas após o sucesso
    expect(incrementUsageMock).toHaveBeenCalledTimes(1)
    expect(incrementUsageMock).toHaveBeenCalledWith('u1', 'mia_chat')
  })

  it('ignora anchorPiece incompleto que não pertence ao closet do usuário', async () => {
    messagesCreateMock.mockResolvedValueOnce({
      content: [{ type: 'text', text: 'Look leve para o dia!' }],
    })

    const res = await POST(
      createChatRequest({
        message: 'Sugira um look casual',
        anchorPiece: { id: 'peca-inexistente' },
      })
    )

    expect(res.status).toBe(200)
    const anthropicCall = messagesCreateMock.mock.calls[0][0]
    const contextMessage = anthropicCall.messages[0].content as string
    expect(contextMessage).not.toContain('PEÇA ÂNCORA')
    expect(incrementUsageMock).toHaveBeenCalledWith('u1', 'mia_chat')
  })

  it('retorna 500 genérico sem details internos quando Anthropic falha e não chama incrementUsage', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    messagesCreateMock.mockRejectedValueOnce(new Error('Anthropic error: sk-ant-secret-key'))

    const res = await POST(createChatRequest())
    expect(res.status).toBe(500)
    const json = await res.json()
    expect(json).toEqual({ error: 'Erro interno' })
    expect(json.details).toBeUndefined()
    expect(incrementUsageMock).not.toHaveBeenCalled()

    consoleErrorSpy.mockRestore()
  })
})
