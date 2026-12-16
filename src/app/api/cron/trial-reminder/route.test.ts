import { beforeEach, describe, expect, it, vi } from 'vitest'

const adminFromMock = vi.fn()
const getUserEmailMock = vi.fn()
const sendEmailMock = vi.fn()

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: adminFromMock,
  }),
  getUserEmail: (...args: unknown[]) => getUserEmailMock(...args),
}))

vi.mock('@/lib/email', () => ({
  sendEmail: (...args: unknown[]) => sendEmailMock(...args),
}))

import { GET } from './route'

function createCronRequest(authHeader?: string) {
  const headers: Record<string, string> = {}
  if (authHeader !== undefined) {
    headers.authorization = authHeader
  }
  return new Request('http://localhost/api/cron/trial-reminder', {
    method: 'GET',
    headers,
  })
}

describe('GET /api/cron/trial-reminder', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.CRON_SECRET = 'cron_secret_test'
    process.env.NEXT_PUBLIC_APP_URL = 'https://miaoutfitai.com.br'
    sendEmailMock.mockResolvedValue(true)
    getUserEmailMock.mockResolvedValue('user@example.com')
  })

  it('retorna 401 quando Authorization está ausente ou incorreto ou CRON_SECRET não está configurado', async () => {
    const noHeaderRes = await GET(createCronRequest())
    expect(noHeaderRes.status).toBe(401)
    expect((await noHeaderRes.json()).error).toBe('Não autorizado')

    const wrongTokenRes = await GET(createCronRequest('Bearer wrong_secret'))
    expect(wrongTokenRes.status).toBe(401)

    delete process.env.CRON_SECRET
    const missingEnvRes = await GET(createCronRequest('Bearer cron_secret_test'))
    expect(missingEnvRes.status).toBe(401)

    expect(adminFromMock).not.toHaveBeenCalled()
    expect(sendEmailMock).not.toHaveBeenCalled()
  })

  it('retorna 200 com contagem zerada quando não há usuários elegíveis', async () => {
    const isNullMock = vi.fn().mockResolvedValue({ data: [], error: null })
    const lteMock = vi.fn().mockReturnValue({ is: isNullMock })
    const gtMock = vi.fn().mockReturnValue({ lte: lteMock })
    const eqPlanMock = vi.fn().mockReturnValue({ gt: gtMock })
    const selectMock = vi.fn().mockReturnValue({ eq: eqPlanMock })

    adminFromMock.mockReturnValue({ select: selectMock })

    const res = await GET(createCronRequest('Bearer cron_secret_test'))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json).toEqual({ candidates: 0, sent: 0 })

    expect(adminFromMock).toHaveBeenCalledWith('profiles')
    expect(selectMock).toHaveBeenCalledWith('id, name, trial_ends_at')
    expect(eqPlanMock).toHaveBeenCalledWith('plan', 'free')
    expect(isNullMock).toHaveBeenCalledWith('trial_reminder_sent_at', null)
    expect(getUserEmailMock).not.toHaveBeenCalled()
    expect(sendEmailMock).not.toHaveBeenCalled()
  })

  it('busca perfis elegíveis, envia e-mail via Resend e marca trial_reminder_sent_at via createAdminClient', async () => {
    const trialEndsAt = new Date(Date.now() + 2 * 86400000).toISOString()
    const profiles = [
      { id: 'u1', name: 'Marina Silva', trial_ends_at: trialEndsAt },
    ]

    const isNullQueryMock = vi.fn().mockResolvedValue({ data: profiles, error: null })
    const lteMock = vi.fn().mockReturnValue({ is: isNullQueryMock })
    const gtMock = vi.fn().mockReturnValue({ lte: lteMock })
    const eqPlanMock = vi.fn().mockReturnValue({ gt: gtMock })
    const selectQueryMock = vi.fn().mockReturnValue({ eq: eqPlanMock })

    const maybeSingleMock = vi.fn().mockResolvedValue({ data: { id: 'u1' } })
    const claimSelectMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock })
    const claimIsNullMock = vi.fn().mockReturnValue({ select: claimSelectMock })
    const claimEqMock = vi.fn().mockReturnValue({ is: claimIsNullMock })
    const updateMock = vi.fn().mockReturnValue({ eq: claimEqMock })

    adminFromMock.mockImplementation(() => ({
      select: selectQueryMock,
      update: updateMock,
    }))

    const res = await GET(createCronRequest('Bearer cron_secret_test'))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json).toEqual({ candidates: 1, sent: 1 })

    // Verifica filtros de elegibilidade (plan === 'free', janela do trial e sem envio prévio)
    expect(eqPlanMock).toHaveBeenCalledWith('plan', 'free')
    expect(gtMock).toHaveBeenCalledWith('trial_ends_at', expect.any(String))
    expect(lteMock).toHaveBeenCalledWith('trial_ends_at', expect.any(String))
    expect(isNullQueryMock).toHaveBeenCalledWith('trial_reminder_sent_at', null)

    // Verifica claim atômico marcando trial_reminder_sent_at
    expect(updateMock).toHaveBeenCalledTimes(1)
    expect(updateMock).toHaveBeenCalledWith({
      trial_reminder_sent_at: expect.any(String),
    })
    expect(claimEqMock).toHaveBeenCalledWith('id', 'u1')
    expect(claimIsNullMock).toHaveBeenCalledWith('trial_reminder_sent_at', null)

    // Verifica envio via Resend
    expect(getUserEmailMock).toHaveBeenCalledTimes(1)
    expect(sendEmailMock).toHaveBeenCalledTimes(1)
    expect(sendEmailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'user@example.com',
        subject: 'Seu teste da Mia termina em breve',
        idempotencyKey: 'trial-ending/u1',
      })
    )
  })

  it('não envia e-mail se o claim atômico concorrente não retornar registro', async () => {
    const trialEndsAt = new Date(Date.now() + 2 * 86400000).toISOString()
    const profiles = [
      { id: 'u-race', name: 'Carlos', trial_ends_at: trialEndsAt },
    ]

    const selectQueryMock = vi.fn().mockReturnValue({
      eq: () => ({
        gt: () => ({
          lte: () => ({
            is: () => Promise.resolve({ data: profiles, error: null }),
          }),
        }),
      }),
    })

    const updateMock = vi.fn().mockReturnValue({
      eq: () => ({
        is: () => ({
          select: () => ({
            maybeSingle: () => Promise.resolve({ data: null }),
          }),
        }),
      }),
    })

    adminFromMock.mockImplementation(() => ({
      select: selectQueryMock,
      update: updateMock,
    }))

    const res = await GET(createCronRequest('Bearer cron_secret_test'))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json).toEqual({ candidates: 1, sent: 0 })
    expect(getUserEmailMock).not.toHaveBeenCalled()
    expect(sendEmailMock).not.toHaveBeenCalled()
  })

  it('reverte trial_reminder_sent_at para null e não reenvia quando o envio pelo Resend falha', async () => {
    const trialEndsAt = new Date(Date.now() + 2 * 86400000).toISOString()
    const profiles = [
      { id: 'u2', name: 'Ana', trial_ends_at: trialEndsAt },
    ]

    const selectQueryMock = vi.fn().mockReturnValue({
      eq: () => ({
        gt: () => ({
          lte: () => ({
            is: () => Promise.resolve({ data: profiles, error: null }),
          }),
        }),
      }),
    })

    const rollbackEqMock = vi.fn().mockResolvedValue({ error: null })
    const claimMaybeSingleMock = vi.fn().mockResolvedValue({ data: { id: 'u2' } })
    const updateMock = vi
      .fn()
      .mockReturnValueOnce({
        eq: () => ({
          is: () => ({
            select: () => ({ maybeSingle: claimMaybeSingleMock }),
          }),
        }),
      })
      .mockReturnValueOnce({
        eq: rollbackEqMock,
      })

    adminFromMock.mockImplementation(() => ({
      select: selectQueryMock,
      update: updateMock,
    }))

    sendEmailMock.mockResolvedValueOnce(false)

    const res = await GET(createCronRequest('Bearer cron_secret_test'))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json).toEqual({ candidates: 1, sent: 0 })

    expect(sendEmailMock).toHaveBeenCalledTimes(1)
    expect(updateMock).toHaveBeenCalledTimes(2)
    expect(updateMock).toHaveBeenNthCalledWith(2, { trial_reminder_sent_at: null })
    expect(rollbackEqMock).toHaveBeenCalledWith('id', 'u2')
  })

  it('retorna 500 genérico quando ocorre erro ao consultar perfis', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    adminFromMock.mockReturnValue({
      select: () => ({
        eq: () => ({
          gt: () => ({
            lte: () => ({
              is: () => Promise.resolve({ data: null, error: new Error('db failure') }),
            }),
          }),
        }),
      }),
    })

    const res = await GET(createCronRequest('Bearer cron_secret_test'))
    expect(res.status).toBe(500)
    const json = await res.json()
    expect(json).toEqual({ error: 'Erro interno' })
    expect(sendEmailMock).not.toHaveBeenCalled()

    consoleErrorSpy.mockRestore()
  })
})
