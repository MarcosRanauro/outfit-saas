import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUser = vi.fn()
const fromMock = vi.fn()
const adminUpdateEqMock = vi.fn()
const adminUpdateMock = vi.fn().mockReturnValue({ eq: adminUpdateEqMock })
const adminFromMock = vi.fn().mockReturnValue({ update: adminUpdateMock })

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser },
    from: fromMock,
  }),
}))

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: adminFromMock,
    storage: {
      from: () => ({
        upload: vi.fn().mockResolvedValue({ error: null }),
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://mock-storage/${path}` } }),
      }),
    },
  }),
}))

vi.mock('@/lib/storage-url', () => ({
  isOwnedStorageUrl: () => true,
}))

import { POST, GET } from './route'

function createPostRequest(photoUrl: string = 'https://supabase.co/storage/v1/object/public/pieces/u1/test.jpg') {
  return new Request('http://localhost/api/pieces/ghost-mannequin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ photo_url: photoUrl }),
  })
}

describe('POST /api/pieces/ghost-mannequin', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
    adminUpdateEqMock.mockResolvedValue({ error: null })
  })

  it('retorna 401 se usuário não estiver autenticado', async () => {
    getUser.mockResolvedValueOnce({ data: { user: null } })
    const res = await POST(createPostRequest())
    expect(res.status).toBe(401)
  })

  it('retorna 403 se o usuário no trial já consumiu 3 fotos', async () => {
    fromMock.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({
            data: {
              plan: 'free',
              trial_ends_at: new Date(Date.now() + 86400000).toISOString(),
              usage_studio_generations: 3,
              extra_ghost_credits: 0,
            },
          }),
        }),
      }),
    })

    const res = await POST(createPostRequest())
    expect(res.status).toBe(403)
    const json = await res.json()
    expect(json.code).toBe('GHOST_CREDITS_EXHAUSTED')
    expect(json.error).toContain('limite de 3 fotos')
  })

  it('retorna 403 se o usuário Pro já consumiu 20 fotos mensais e não tem créditos extras', async () => {
    fromMock.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({
            data: { plan: 'pro', usage_studio_generations: 20, extra_ghost_credits: 0, usage_reset_at: new Date().toISOString() },
          }),
        }),
      }),
    })

    const res = await POST(createPostRequest())
    expect(res.status).toBe(403)
    const json = await res.json()
    expect(json.code).toBe('GHOST_CREDITS_EXHAUSTED')
    expect(json.error).toContain('20 fotos mensais utilizadas')
  })

  it('desconta crédito usando createAdminClient (service_role) após gerar manequim fantasma', async () => {
    fromMock.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({
            data: {
              plan: 'free',
              trial_ends_at: new Date(Date.now() + 86400000).toISOString(),
              usage_studio_generations: 1,
              extra_ghost_credits: 0,
            },
          }),
        }),
      }),
    })

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
      })
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new Uint8Array([4, 5, 6]).buffer,
      })
    vi.stubGlobal('fetch', fetchMock)

    const res = await POST(createPostRequest())
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.remaining_credits).toBe(1)

    expect(adminFromMock).toHaveBeenCalledWith('profiles')
    expect(adminUpdateMock).toHaveBeenCalledWith({ usage_studio_generations: 2 })
    expect(adminUpdateEqMock).toHaveBeenCalledWith('id', 'u1')

    vi.unstubAllGlobals()
  })

  it('retorna 500 se o desconto via createAdminClient falhar', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    fromMock.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({
            data: {
              plan: 'free',
              trial_ends_at: new Date(Date.now() + 86400000).toISOString(),
              usage_studio_generations: 1,
              extra_ghost_credits: 0,
            },
          }),
        }),
      }),
    })

    adminUpdateEqMock.mockResolvedValueOnce({ error: { message: 'db failure' } })

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
      })
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new Uint8Array([4, 5, 6]).buffer,
      })
    vi.stubGlobal('fetch', fetchMock)

    const res = await POST(createPostRequest())
    expect(res.status).toBe(500)

    vi.unstubAllGlobals()
    consoleSpy.mockRestore()
  })
})
