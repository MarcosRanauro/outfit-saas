import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GET } from './route'

describe('GET /api/weather', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('retorna previsão atual com sucesso quando lat e lon são fornecidos', async () => {
    const mockWeatherResponse = {
      current: {
        weathercode: 0,
        temperature_2m: 23.4,
      },
    }

    vi.spyOn(global, 'fetch').mockImplementation(async (url: RequestInfo | URL) => {
      const urlStr = String(url)
      if (urlStr.includes('open-meteo.com')) {
        return {
          ok: true,
          json: async () => mockWeatherResponse,
        } as unknown as Response
      }
      if (urlStr.includes('bigdatacloud.net')) {
        return {
          ok: true,
          json: async () => ({ city: 'São Paulo' }),
        } as unknown as Response
      }
      return { ok: false } as unknown as Response
    })

    const req = new Request('http://localhost:3000/api/weather?lat=-23.55&lon=-46.63')
    const res = await GET(req)
    expect(res.status).toBe(200)

    const data = await res.json()
    expect(data.temp).toBe(23)
    expect(data.desc).toBe('Céu limpo')
    expect(data.icon).toBe('☀️')
    expect(data.city).toBe('São Paulo')
  })

  it('usa fallback de coordenadas quando lat e lon não são passados', async () => {
    const mockWeatherResponse = {
      current: {
        weathercode: 2,
        temperature_2m: 19.8,
      },
    }

    vi.spyOn(global, 'fetch').mockImplementation(async (url: RequestInfo | URL) => {
      const urlStr = String(url)
      if (urlStr.includes('open-meteo.com')) {
        return {
          ok: true,
          json: async () => mockWeatherResponse,
        } as unknown as Response
      }
      return { ok: false } as unknown as Response
    })

    const req = new Request('http://localhost:3000/api/weather')
    const res = await GET(req)
    expect(res.status).toBe(200)

    const data = await res.json()
    expect(data.temp).toBe(20)
    expect(data.desc).toBe('Parcialmente nublado')
    expect(data.icon).toBe('⛅')
    expect(data.city).toBe('São Paulo')
  })

  it('geocodifica cidade e retorna previsão atual com coordenadas resolvidas', async () => {
    vi.spyOn(global, 'fetch').mockImplementation(async (url: RequestInfo | URL) => {
      const urlStr = String(url)
      if (urlStr.includes('geocoding-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                name: 'Paris',
                latitude: 48.8566,
                longitude: 2.3522,
              },
            ],
          }),
        } as unknown as Response
      }
      if (urlStr.includes('api.open-meteo.com')) {
        expect(urlStr).toContain('latitude=48.8566')
        expect(urlStr).toContain('longitude=2.3522')
        return {
          ok: true,
          json: async () => ({
            current: {
              weathercode: 61,
              temperature_2m: 13.6,
            },
          }),
        } as unknown as Response
      }
      return { ok: false } as unknown as Response
    })

    const req = new Request('http://localhost:3000/api/weather?city=Paris')
    const res = await GET(req)
    expect(res.status).toBe(200)

    const data = await res.json()
    expect(data.temp).toBe(14)
    expect(data.desc).toBe('Chuva')
    expect(data.icon).toBe('🌧️')
    expect(data.city).toBe('Paris')
    expect(data.lat).toBe(48.8566)
    expect(data.lon).toBe(2.3522)
  })

  it('retorna 404 com código CITY_NOT_FOUND quando a cidade não é encontrada', async () => {
    vi.spyOn(global, 'fetch').mockImplementation(async (url: RequestInfo | URL) => {
      const urlStr = String(url)
      if (urlStr.includes('geocoding-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({ results: [] }),
        } as unknown as Response
      }
      return { ok: false } as unknown as Response
    })

    const req = new Request('http://localhost:3000/api/weather?city=CidadeInexistenteXYZ')
    const res = await GET(req)
    expect(res.status).toBe(404)

    const data = await res.json()
    expect(data.code).toBe('CITY_NOT_FOUND')
  })
})
