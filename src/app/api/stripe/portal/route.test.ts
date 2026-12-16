import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUserMock = vi.fn()
const singleMock = vi.fn()
const eqMock = vi.fn().mockReturnValue({ single: singleMock })
const selectMock = vi.fn().mockReturnValue({ eq: eqMock })
const fromMock = vi.fn().mockReturnValue({ select: selectMock })

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: getUserMock },
    from: fromMock,
  }),
}))

const portalSessionCreateMock = vi.fn()

vi.mock('stripe', () => ({
  default: vi.fn().mockImplementation(() => ({
    billingPortal: {
      sessions: {
        create: portalSessionCreateMock,
      },
    },
  })),
}))

import { POST } from './route'

describe('POST /api/stripe/portal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.STRIPE_SECRET_KEY = 'sk_test_123'
    process.env.NEXT_PUBLIC_APP_URL = 'https://miaoutfitai.com.br'

    getUserMock.mockResolvedValue({
      data: { user: { id: 'user_123', email: 'test@example.com' } },
    })
    singleMock.mockResolvedValue({
      data: { stripe_customer_id: 'cus_portal_123' },
    })
    portalSessionCreateMock.mockResolvedValue({
      url: 'https://billing.stripe.com/p/session/bps_test_123',
    })
  })

  it('retorna 401 quando usuário não está autenticado', async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: null } })

    const res = await POST()
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Não autorizado')
    expect(fromMock).not.toHaveBeenCalled()
    expect(portalSessionCreateMock).not.toHaveBeenCalled()
  })

  it('retorna 400 quando usuário não possui stripe_customer_id no perfil', async () => {
    singleMock.mockResolvedValueOnce({
      data: { stripe_customer_id: null },
    })

    const res = await POST()
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBe('Nenhuma assinatura encontrada')
    expect(fromMock).toHaveBeenCalledWith('profiles')
    expect(selectMock).toHaveBeenCalledWith('stripe_customer_id')
    expect(eqMock).toHaveBeenCalledWith('id', 'user_123')
    expect(portalSessionCreateMock).not.toHaveBeenCalled()
  })

  it('retorna 400 quando o perfil não é encontrado', async () => {
    singleMock.mockResolvedValueOnce({
      data: null,
    })

    const res = await POST()
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBe('Nenhuma assinatura encontrada')
    expect(portalSessionCreateMock).not.toHaveBeenCalled()
  })

  it('cria sessão do Billing Portal na Stripe com customer e return_url corretos', async () => {
    const res = await POST()
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json).toEqual({
      url: 'https://billing.stripe.com/p/session/bps_test_123',
    })

    expect(portalSessionCreateMock).toHaveBeenCalledTimes(1)
    expect(portalSessionCreateMock).toHaveBeenCalledWith({
      customer: 'cus_portal_123',
      return_url: 'https://miaoutfitai.com.br/perfil',
    })
  })

  it('retorna 500 genérico sem expor detalhes sensíveis quando a API da Stripe falha', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    portalSessionCreateMock.mockRejectedValueOnce(
      new Error('No such customer cus_secret_leak with sk_live_secret')
    )

    const res = await POST()
    expect(res.status).toBe(500)
    const json = await res.json()
    expect(json).toEqual({ error: 'Erro ao abrir portal' })
    expect(json.details).toBeUndefined()

    consoleErrorSpy.mockRestore()
  })
})
