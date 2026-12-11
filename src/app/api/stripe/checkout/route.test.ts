import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUserMock = vi.fn()
const singleMock = vi.fn()
const eqMock = vi.fn().mockReturnValue({ single: singleMock })
const selectMock = vi.fn().mockReturnValue({ eq: eqMock })
const updateMock = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) })
const fromMock = vi.fn().mockReturnValue({
  select: selectMock,
  update: updateMock,
})

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: getUserMock },
    from: fromMock,
  }),
}))

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: fromMock,
  }),
}))

const sessionCreateMock = vi.fn()
const customerCreateMock = vi.fn()

vi.mock('stripe', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      customers: {
        create: customerCreateMock,
      },
      checkout: {
        sessions: {
          create: sessionCreateMock,
        },
      },
    })),
  }
})

import { POST } from './route'

function createRequest(body: Record<string, unknown> = {}) {
  return new Request('http://localhost/api/stripe/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/stripe/checkout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    delete process.env.STRIPE_PRICE_ID
    delete process.env.STRIPE_PRICE_ADDON_10
    delete process.env.STRIPE_PRICE_ADDON_25
    delete process.env.STRIPE_PRICE_ADDON_50
    delete process.env.STRIPE_PRICE_ADDON_100
    delete process.env.NEXT_PUBLIC_STRIPE_PRICE_ADDON_10
    delete process.env.NEXT_PUBLIC_STRIPE_PRICE_ADDON_25
    delete process.env.NEXT_PUBLIC_STRIPE_PRICE_ADDON_50
    delete process.env.NEXT_PUBLIC_STRIPE_PRICE_ADDON_100

    getUserMock.mockResolvedValue({
      data: { user: { id: 'user_123', email: 'test@example.com' } },
    })

    singleMock.mockResolvedValue({
      data: { name: 'User Test', stripe_customer_id: 'cus_123', plan: 'free' },
    })

    sessionCreateMock.mockResolvedValue({
      url: 'https://checkout.stripe.com/pay/cs_test_123',
    })
  })

  it('retorna 400 com mensagem clara quando a variável de preço não está configurada', async () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    const res = await POST(createRequest())
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBe('Variável de preço do Stripe não configurada')
    expect(consoleSpy).not.toHaveBeenCalled()

    consoleSpy.mockRestore()
  })

  it('retorna 400 com mensagem clara quando pacote add-on não possui variável configurada', async () => {
    const res = await POST(createRequest({ package_id: 'addon_10' }))
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBe('Variável de preço do Stripe não configurada')
  })

  it('cria checkout com sucesso quando o priceId de pacote add-on está configurado no env', async () => {
    process.env.STRIPE_PRICE_ADDON_10 = 'price_addon_10_test'
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    const res = await POST(createRequest({ package_id: 'addon_10' }))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.url).toBe('https://checkout.stripe.com/pay/cs_test_123')
    expect(consoleSpy).not.toHaveBeenCalled()

    expect(sessionCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'payment',
        line_items: [{ price: 'price_addon_10_test', quantity: 1 }],
        metadata: expect.objectContaining({
          supabase_user_id: 'user_123',
          addon_package_id: 'addon_10',
          addon_photos: '10',
        }),
      })
    )

    consoleSpy.mockRestore()
  })

  it('cria checkout com sucesso quando o priceId de pacote add-on está configurado com prefixo NEXT_PUBLIC_', async () => {
    process.env.NEXT_PUBLIC_STRIPE_PRICE_ADDON_25 = 'price_addon_25_public_test'

    const res = await POST(createRequest({ package_id: 'addon_25' }))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.url).toBe('https://checkout.stripe.com/pay/cs_test_123')

    expect(sessionCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'payment',
        line_items: [{ price: 'price_addon_25_public_test', quantity: 1 }],
      })
    )
  })

  it('cria checkout com sucesso para assinatura Pro quando STRIPE_PRICE_ID está configurado', async () => {
    process.env.STRIPE_PRICE_ID = 'price_pro_monthly_test'

    const res = await POST(createRequest())
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.url).toBe('https://checkout.stripe.com/pay/cs_test_123')

    expect(sessionCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'subscription',
        line_items: [{ price: 'price_pro_monthly_test', quantity: 1 }],
      })
    )
  })

  it('aceita POST sem body mesmo com Content-Type application/json para assinatura Pro', async () => {
    process.env.STRIPE_PRICE_ID = 'price_pro_monthly_test'

    const req = new Request('http://localhost/api/stripe/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.url).toBe('https://checkout.stripe.com/pay/cs_test_123')
    expect(sessionCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'subscription',
        line_items: [{ price: 'price_pro_monthly_test', quantity: 1 }],
      })
    )
  })

  it('retorna 400 quando package_id é inválido', async () => {
    const res = await POST(createRequest({ package_id: 'addon_999' }))
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBe('Requisição inválida')
    expect(sessionCreateMock).not.toHaveBeenCalled()
  })

  it('rejeita com 400 quando cliente envia priceId ou price_id arbitrário no body', async () => {
    process.env.STRIPE_PRICE_ID = 'price_pro_monthly_test'
    process.env.STRIPE_PRICE_ADDON_10 = 'price_addon_10_test'
    process.env.STRIPE_PRICE_ADDON_100 = 'price_addon_100_test'

    const resPro = await POST(createRequest({ priceId: 'price_evil_override' }))
    expect(resPro.status).toBe(400)

    const resAddon = await POST(
      createRequest({ package_id: 'addon_100', price_id: 'price_addon_10_test' })
    )
    expect(resAddon.status).toBe(400)

    const resEnvKey = await POST(
      createRequest({ package_id: 'addon_100', priceId: 'STRIPE_PRICE_ADDON_10' })
    )
    expect(resEnvKey.status).toBe(400)

    expect(sessionCreateMock).not.toHaveBeenCalled()
  })

  it('retorna 500 sem expor details quando ocorre erro interno no Stripe', async () => {
    process.env.STRIPE_PRICE_ID = 'price_pro_monthly_test'
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    sessionCreateMock.mockRejectedValueOnce(new Error('No such price: sk_live_secret_leak'))

    const res = await POST(createRequest())
    expect(res.status).toBe(500)
    const json = await res.json()
    expect(json).toEqual({ error: 'Erro ao criar sessão de pagamento' })
    expect(json.details).toBeUndefined()

    consoleErrorSpy.mockRestore()
  })
})
