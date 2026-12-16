import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUserMock = vi.fn()
const checkRateLimitMock = vi.fn()
const incrementUsageMock = vi.fn()
const moderatePhotoBase64Mock = vi.fn()
const messagesCreateMock = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: getUserMock },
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

vi.mock('@/lib/moderation-server', () => ({
  moderatePhotoBase64: (...args: unknown[]) => moderatePhotoBase64Mock(...args),
}))

vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: {
      create: (...args: unknown[]) => messagesCreateMock(...args),
    },
  })),
}))

import { POST } from './route'

function createAnalyzeRequest(
  body: Record<string, unknown> | string = {
    imageBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB',
    mimeType: 'image/png',
  }
) {
  return new Request('http://localhost/api/pieces/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

describe('POST /api/pieces/analyze', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } } })
    checkRateLimitMock.mockResolvedValue({
      allowed: true,
      plan: 'trial',
      limit: 999,
      used: 0,
    })
    moderatePhotoBase64Mock.mockResolvedValue({ status: 'approved' })
    incrementUsageMock.mockResolvedValue(undefined)
  })

  it('retorna 401 quando usuário não está autenticado', async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: null } })

    const res = await POST(createAnalyzeRequest())
    expect(res.status).toBe(401)
    expect(checkRateLimitMock).not.toHaveBeenCalled()
    expect(moderatePhotoBase64Mock).not.toHaveBeenCalled()
    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('retorna 403 TRIAL_EXPIRED quando checkRateLimit bloqueia antes da moderação e da Anthropic', async () => {
    checkRateLimitMock.mockResolvedValueOnce({
      allowed: false,
      plan: 'expired',
      limit: 0,
      used: 0,
      reason: 'trial_expired',
    })

    const res = await POST(createAnalyzeRequest())
    expect(res.status).toBe(403)
    const json = await res.json()
    expect(json.code).toBe('TRIAL_EXPIRED')
    expect(checkRateLimitMock).toHaveBeenCalledWith('u1', 'pieces_analyze')
    expect(moderatePhotoBase64Mock).not.toHaveBeenCalled()
    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('retorna 429 RATE_LIMITED quando checkRateLimit bloqueia antes da moderação e da Anthropic', async () => {
    checkRateLimitMock.mockResolvedValueOnce({
      allowed: false,
      plan: 'free',
      limit: 5,
      used: 5,
      reason: 'rate_limited',
    })

    const res = await POST(createAnalyzeRequest())
    expect(res.status).toBe(429)
    const json = await res.json()
    expect(json.code).toBe('RATE_LIMITED')
    expect(checkRateLimitMock).toHaveBeenCalledWith('u1', 'pieces_analyze')
    expect(moderatePhotoBase64Mock).not.toHaveBeenCalled()
    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('retorna 400 quando o body falha na validação do piecesAnalyzeBodySchema', async () => {
    const emptyRes = await POST(createAnalyzeRequest({ imageBase64: '' }))
    expect(emptyRes.status).toBe(400)
    expect((await emptyRes.json()).error).toBe('Requisição inválida')

    const missingRes = await POST(createAnalyzeRequest({ mimeType: 'image/jpeg' }))
    expect(missingRes.status).toBe(400)

    const invalidJsonRes = await POST(createAnalyzeRequest('{broken'))
    expect(invalidJsonRes.status).toBe(400)

    expect(moderatePhotoBase64Mock).not.toHaveBeenCalled()
    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('retorna 422 quando moderatePhotoBase64 sinaliza conteúdo impróprio sem chamar Anthropic ou incrementUsage', async () => {
    moderatePhotoBase64Mock.mockResolvedValueOnce({ status: 'flagged', categories: { sexual: true } })

    const res = await POST(createAnalyzeRequest())
    expect(res.status).toBe(422)
    const json = await res.json()
    expect(json.code).toBe('CONTENT_FLAGGED')
    expect(moderatePhotoBase64Mock).toHaveBeenCalledWith(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB',
      'image/png'
    )
    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('retorna 503 quando moderatePhotoBase64 está indisponível sem chamar Anthropic ou incrementUsage', async () => {
    moderatePhotoBase64Mock.mockResolvedValueOnce({ status: 'unavailable' })

    const res = await POST(createAnalyzeRequest())
    expect(res.status).toBe(503)
    const json = await res.json()
    expect(json.code).toBe('MODERATION_UNAVAILABLE')
    expect(messagesCreateMock).not.toHaveBeenCalled()
    expect(incrementUsageMock).not.toHaveBeenCalled()
  })

  it('retorna 200 com resposta validada pelo pieceAnalysisSchema (fallback null para enums fora da lista) e chama incrementUsage', async () => {
    messagesCreateMock.mockResolvedValueOnce({
      content: [
        {
          type: 'text',
          text: `\`\`\`json
{
  "name": "Camisa Linho Terracota",
  "category": "Camisa",
  "color": "Terracota",
  "color_secondary": null,
  "brand": "Reserva",
  "fit": "Modelagem Inventada",
  "style_type": "Estilo Desconhecido",
  "season": "Verão",
  "description": "Camisa de linho leve com textura natural."
}
\`\`\``,
        },
      ],
    })

    const res = await POST(createAnalyzeRequest({ imageBase64: 'abc123', mimeType: 'image/svg+xml' }))
    expect(res.status).toBe(200)
    const json = await res.json()

    expect(moderatePhotoBase64Mock).toHaveBeenCalledWith('abc123', 'image/jpeg')
    expect(json.suggestion).toEqual({
      name: 'Camisa Linho Terracota',
      category: 'Camisa',
      color: 'Terracota',
      color_secondary: null,
      brand: 'Reserva',
      fit: null,
      style_type: null,
      season: 'Verão',
      description: 'Camisa de linho leve com textura natural.',
    })
    expect(incrementUsageMock).toHaveBeenCalledTimes(1)
    expect(incrementUsageMock).toHaveBeenCalledWith('u1', 'pieces_analyze')
  })

  it('retorna 500 e não chama incrementUsage quando Anthropic retorna JSON inválido', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    messagesCreateMock.mockResolvedValueOnce({
      content: [{ type: 'text', text: 'Não consegui analisar {json quebrado' }],
    })

    const res = await POST(createAnalyzeRequest())
    expect(res.status).toBe(500)
    const json = await res.json()
    expect(json).toEqual({ error: 'Erro na análise' })
    expect(incrementUsageMock).not.toHaveBeenCalled()

    consoleErrorSpy.mockRestore()
  })

  it('retorna 500 genérico e não chama incrementUsage quando Anthropic lança erro', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    messagesCreateMock.mockRejectedValueOnce(new Error('Anthropic failure: sk-ant-secret'))

    const res = await POST(createAnalyzeRequest())
    expect(res.status).toBe(500)
    const json = await res.json()
    expect(json).toEqual({ error: 'Erro interno' })
    expect(json.details).toBeUndefined()
    expect(incrementUsageMock).not.toHaveBeenCalled()

    consoleErrorSpy.mockRestore()
  })
})
