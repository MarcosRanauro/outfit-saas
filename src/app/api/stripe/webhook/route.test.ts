import { beforeEach, describe, expect, it, vi } from 'vitest'

const constructEventMock = vi.fn()

vi.mock('stripe', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      webhooks: {
        constructEvent: constructEventMock,
      },
    })),
  }
})

const insertEventMock = vi.fn()
const deleteEqMock = vi.fn()
const deleteEventMock = vi.fn().mockReturnValue({ eq: deleteEqMock })

const updateEqMock = vi.fn()
const updateMock = vi.fn().mockReturnValue({ eq: updateEqMock })
const singleMock = vi.fn()
const eqMock = vi.fn().mockReturnValue({ single: singleMock })
const selectMock = vi.fn().mockReturnValue({ eq: eqMock })

const fromMock = vi.fn((table: string) => {
  if (table === 'stripe_webhook_events') {
    return {
      insert: insertEventMock,
      delete: deleteEventMock,
    }
  }
  return {
    select: selectMock,
    update: updateMock,
  }
})

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: fromMock,
  }),
  getUserEmail: vi.fn(),
}))

vi.mock('@/lib/email', () => ({
  sendEmail: vi.fn().mockResolvedValue({ id: 'mock-email' }),
}))

import { POST } from './route'

function createWebhookRequest(body: string = '{}', signature: string = 'sig_test') {
  return new Request('http://localhost/api/stripe/webhook', {
    method: 'POST',
    headers: {
      'stripe-signature': signature,
    },
    body,
  })
}

describe('POST /api/stripe/webhook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.STRIPE_SECRET_KEY = 'sk_test_123'
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_123'
    insertEventMock.mockResolvedValue({ error: null })
    deleteEqMock.mockResolvedValue({ error: null })
    updateEqMock.mockResolvedValue({ error: null })
  })

  it('retorna 400 se a assinatura do webhook for inválida', async () => {
    constructEventMock.mockImplementationOnce(() => {
      throw new Error('Invalid signature')
    })

    const res = await POST(createWebhookRequest('invalid-payload'))
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBe('Webhook inválido')
  })

  it('adiciona créditos extras ao identificar pacote do ADDON_PACKAGES no checkout.session.completed com payment_status paid', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_addon_25',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_25',
          mode: 'payment',
          payment_status: 'paid',
          metadata: {
            supabase_user_id: 'user_123',
            addon_package_id: 'addon_25',
          },
        },
      },
    })

    singleMock.mockResolvedValueOnce({
      data: { extra_ghost_credits: 5 },
      error: null,
    })

    const res = await POST(createWebhookRequest())
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.received).toBe(true)

    expect(fromMock).toHaveBeenCalledWith('stripe_webhook_events')
    expect(insertEventMock).toHaveBeenCalledWith({
      stripe_event_id: 'evt_addon_25',
      event_type: 'checkout.session.completed',
      stripe_session_id: 'cs_test_25',
      user_id: 'user_123',
    })

    // Deve buscar perfil com extra_ghost_credits
    expect(fromMock).toHaveBeenCalledWith('profiles')
    expect(selectMock).toHaveBeenCalledWith('extra_ghost_credits')
    expect(eqMock).toHaveBeenCalledWith('id', 'user_123')

    // Deve somar 25 créditos aos 5 existentes
    expect(updateMock).toHaveBeenCalledWith({ extra_ghost_credits: 30 })
  })

  it('adiciona créditos quando especificado via addon_photos no metadata com payment_status paid', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_addon_photos_10',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_10',
          mode: 'payment',
          payment_status: 'paid',
          metadata: {
            supabase_user_id: 'user_456',
            addon_photos: '10',
          },
        },
      },
    })

    singleMock.mockResolvedValueOnce({
      data: { extra_ghost_credits: 0 },
      error: null,
    })

    const res = await POST(createWebhookRequest())
    expect(res.status).toBe(200)

    expect(updateMock).toHaveBeenCalledWith({ extra_ghost_credits: 10 })
  })

  it('não credita novamente e retorna 200 quando o evento já foi processado (duplicado 23505)', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_duplicate_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_dup',
          mode: 'payment',
          payment_status: 'paid',
          metadata: {
            supabase_user_id: 'user_123',
            addon_package_id: 'addon_25',
          },
        },
      },
    })

    insertEventMock.mockResolvedValueOnce({
      error: { code: '23505', message: 'duplicate key value violates unique constraint' },
    })

    const res = await POST(createWebhookRequest())
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json).toEqual({ received: true, duplicate: true })

    expect(fromMock).not.toHaveBeenCalledWith('profiles')
    expect(updateMock).not.toHaveBeenCalled()
  })

  it('não credita extra_ghost_credits quando payment_status !== paid (ex.: unpaid)', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_unpaid_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_unpaid',
          mode: 'payment',
          payment_status: 'unpaid',
          metadata: {
            supabase_user_id: 'user_123',
            addon_package_id: 'addon_25',
          },
        },
      },
    })

    const res = await POST(createWebhookRequest())
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json).toEqual({ received: true })

    expect(insertEventMock).not.toHaveBeenCalled()
    expect(fromMock).not.toHaveBeenCalledWith('profiles')
    expect(updateMock).not.toHaveBeenCalled()
  })

  it('remove o claim do evento e retorna 500 se falhar ao creditar o perfil', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_fail_credit_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_fail',
          mode: 'payment',
          payment_status: 'paid',
          metadata: {
            supabase_user_id: 'user_123',
            addon_package_id: 'addon_25',
          },
        },
      },
    })

    singleMock.mockResolvedValueOnce({
      data: { extra_ghost_credits: 5 },
      error: null,
    })
    updateEqMock.mockResolvedValueOnce({
      error: new Error('DB update failed'),
    })

    const res = await POST(createWebhookRequest())
    expect(res.status).toBe(500)
    expect(deleteEventMock).toHaveBeenCalled()
    expect(deleteEqMock).toHaveBeenCalledWith('stripe_event_id', 'evt_fail_credit_1')
  })
})
