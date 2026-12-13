import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUser = vi.fn()
const fromMock = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser },
    from: fromMock,
  }),
}))

import { POST, GET } from './route'

function createPostRequest(body: Record<string, unknown>) {
  return new Request('http://localhost/api/pieces', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/pieces', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co'
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
  })

  it('retorna 401 se usuário não estiver autenticado', async () => {
    getUser.mockResolvedValueOnce({ data: { user: null } })
    const res = await POST(createPostRequest({ name: 'Camisa', category: 'Superior' }))
    expect(res.status).toBe(401)
  })

  it('retorna 400 se nome ou categoria não forem fornecidos', async () => {
    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({
                data: { plan: 'free', trial_ends_at: new Date(Date.now() + 86400000).toISOString() },
              }),
            }),
          }),
        }
      }
      if (table === 'pieces') {
        return {
          select: () => ({ eq: () => Promise.resolve({ count: 5, error: null }) }),
        }
      }
      return {}
    })

    const res = await POST(createPostRequest({ name: '' }))
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBe('Requisição inválida')
  })

  it('rejeita com 400 quando photo_url é externa ou de outro usuário', async () => {
    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({ data: { plan: 'pro' } }),
            }),
          }),
        }
      }
      return {}
    })

    const externalRes = await POST(
      createPostRequest({
        name: 'Camisa',
        category: 'Camisa',
        photo_url: 'https://evil.com/photo.jpg',
      })
    )
    expect(externalRes.status).toBe(400)

    const otherUserRes = await POST(
      createPostRequest({
        name: 'Camisa',
        category: 'Camisa',
        photo_url: 'https://proj.supabase.co/storage/v1/object/public/pieces/u2/photo.jpg',
      })
    )
    expect(otherUserRes.status).toBe(400)
  })

  it('rejeita com 400 quando photos[] contém URL não pertencente ao usuário', async () => {
    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({ data: { plan: 'pro' } }),
            }),
          }),
        }
      }
      return {}
    })

    const res = await POST(
      createPostRequest({
        name: 'Camisa',
        category: 'Camisa',
        photo_url: 'https://proj.supabase.co/storage/v1/object/public/pieces/u1/ok.jpg',
        photos: [
          { url: 'https://proj.supabase.co/storage/v1/object/public/pieces/u1/ok.jpg', isCover: true },
          { url: 'https://proj.supabase.co/storage/v1/object/public/pieces/u2/steal.jpg', isCover: false },
        ],
      })
    )
    expect(res.status).toBe(400)
  })

  it('faz rollback deletando a peça se o insert em piece_photos falhar', async () => {
    const mockPiece = { id: 'p-rollback', name: 'Jaqueta', category: 'Casaco / Jaqueta' }
    const deleteUserEq = vi.fn().mockResolvedValue({ error: null })
    const deleteIdEq = vi.fn().mockReturnValue({ eq: deleteUserEq })
    const deletePieces = vi.fn().mockReturnValue({ eq: deleteIdEq })

    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({ data: { plan: 'pro' } }),
            }),
          }),
        }
      }
      if (table === 'pieces') {
        return {
          insert: () => ({
            select: () => ({
              single: () => Promise.resolve({ data: mockPiece, error: null }),
            }),
          }),
          delete: deletePieces,
        }
      }
      if (table === 'piece_photos') {
        return {
          insert: () => Promise.resolve({ error: { message: 'db failure' } }),
        }
      }
      return {}
    })

    const res = await POST(
      createPostRequest({
        name: 'Jaqueta',
        category: 'Casaco / Jaqueta',
        photo_url: 'https://proj.supabase.co/storage/v1/object/public/pieces/u1/jaqueta.jpg',
        photos: [
          { url: 'https://proj.supabase.co/storage/v1/object/public/pieces/u1/jaqueta.jpg', isCover: true },
        ],
      })
    )

    expect(res.status).toBe(500)
    expect(deletePieces).toHaveBeenCalledTimes(1)
    expect(deleteIdEq).toHaveBeenCalledWith('id', 'p-rollback')
    expect(deleteUserEq).toHaveBeenCalledWith('user_id', 'u1')
  })

  it('bloqueia com 403 quando usuário no trial já possui 20 peças', async () => {
    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({ data: { plan: 'free', trial_ends_at: new Date(Date.now() + 86400000).toISOString() } }),
            }),
          }),
        }
      }
      if (table === 'pieces') {
        return {
          select: () => ({
            eq: () => Promise.resolve({ count: 20, error: null }),
          }),
        }
      }
      return {}
    })

    const res = await POST(createPostRequest({ name: 'Camiseta 21', category: 'Superior' }))
    expect(res.status).toBe(403)
    const json = await res.json()
    expect(json.code).toBe('TRIAL_PIECES_LIMIT_REACHED')
    expect(json.error).toContain('limite de 20 peças')
  })

  it('permite cadastrar quando usuário no trial possui menos de 20 peças', async () => {
    const mockPiece = { id: 'p1', name: 'Camisa 20', category: 'Superior' }

    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({
                data: { plan: 'free', trial_ends_at: new Date(Date.now() + 86400000).toISOString() },
              }),
            }),
          }),
        }
      }
      if (table === 'pieces') {
        return {
          select: () => ({
            eq: () => Promise.resolve({ count: 19, error: null }),
          }),
          insert: () => ({
            select: () => ({
              single: () => Promise.resolve({ data: mockPiece, error: null }),
            }),
          }),
        }
      }
      return {}
    })

    const res = await POST(createPostRequest({ name: 'Camisa 20', category: 'Superior' }))
    expect(res.status).toBe(201)
    const json = await res.json()
    expect(json.piece).toEqual(mockPiece)
  })

  it('permite cadastrar sem checagem de limite quando usuário é Pro', async () => {
    const mockPiece = { id: 'p99', name: 'Jaqueta Pro', category: 'Superior' }

    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({ data: { plan: 'pro' } }),
            }),
          }),
        }
      }
      if (table === 'pieces') {
        return {
          insert: () => ({
            select: () => ({
              single: () => Promise.resolve({ data: mockPiece, error: null }),
            }),
          }),
        }
      }
      return {}
    })

    const res = await POST(createPostRequest({ name: 'Jaqueta Pro', category: 'Superior' }))
    expect(res.status).toBe(201)
    const json = await res.json()
    expect(json.piece).toEqual(mockPiece)
  })

  it('bloqueia com 403 TRIAL_EXPIRED quando trial expirou no plano free', async () => {
    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({
                data: { plan: 'free', trial_ends_at: new Date(Date.now() - 86400000).toISOString() },
              }),
            }),
          }),
        }
      }
      return {}
    })

    const res = await POST(createPostRequest({ name: 'Camisa Nova', category: 'Superior' }))
    expect(res.status).toBe(403)
    const json = await res.json()
    expect(json.code).toBe('TRIAL_EXPIRED')
    expect(json.error).toContain('Plano Pro')
  })

  it('bloqueia com 403 TRIAL_EXPIRED quando trial_ends_at está ausente no plano free', async () => {
    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({ data: { plan: 'free', trial_ends_at: null } }),
            }),
          }),
        }
      }
      return {}
    })

    const res = await POST(createPostRequest({ name: 'Camisa Nova', category: 'Superior' }))
    expect(res.status).toBe(403)
    const json = await res.json()
    expect(json.code).toBe('TRIAL_EXPIRED')
  })
})

describe('GET /api/pieces', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co'
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
  })

  it('retorna can_add_more: false quando plan !== pro e trial expirou', async () => {
    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({
                data: { plan: 'free', trial_ends_at: new Date(Date.now() - 86400000).toISOString() },
              }),
            }),
          }),
        }
      }
      if (table === 'pieces') {
        return {
          select: () => ({
            eq: () => ({
              order: () => Promise.resolve({ count: 5, data: [], error: null }),
            }),
          }),
        }
      }
      return {}
    })

    const res = await GET()
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.can_add_more).toBe(false)
  })

  it('retorna can_add_more: true quando trial está ativo e abaixo do limite', async () => {
    fromMock.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({
                data: { plan: 'free', trial_ends_at: new Date(Date.now() + 86400000).toISOString() },
              }),
            }),
          }),
        }
      }
      if (table === 'pieces') {
        return {
          select: () => ({
            eq: () => ({
              order: () => Promise.resolve({ count: 5, data: [], error: null }),
            }),
          }),
        }
      }
      return {}
    })

    const res = await GET()
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.can_add_more).toBe(true)
  })
})
