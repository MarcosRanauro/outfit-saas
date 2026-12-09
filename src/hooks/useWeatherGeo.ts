'use client'

import { useCallback, useEffect, useState } from 'react'

export interface WeatherData {
  temp: number
  desc: string
  icon: string
  city: string
}

const WEATHER_CACHE_KEY = 'mia_closet_weather'
const WEATHER_CACHE_TTL_MS = 30 * 60 * 1000

function readWeatherCache(): WeatherData | null {
  if (typeof window === 'undefined') return null
  try {
    const cached = sessionStorage.getItem(WEATHER_CACHE_KEY)
    if (!cached) return null
    const parsed = JSON.parse(cached) as { timestamp?: number; data?: WeatherData }
    if (parsed.timestamp && Date.now() - parsed.timestamp < WEATHER_CACHE_TTL_MS && parsed.data) {
      return parsed.data
    }
  } catch {}
  return null
}

async function resolveWeatherFromApi(): Promise<WeatherData | null> {
  let coords: { lat: number; lon: number } | null = null
  try {
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 6000, maximumAge: 300000 })
      })
      coords = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
      }
    }
  } catch {
    // Sem permissão de geolocalização ou timeout, continua para fallback no endpoint
  }

  const url = coords ? `/api/weather?lat=${coords.lat}&lon=${coords.lon}` : '/api/weather'
  const res = await fetch(url)
  if (!res.ok) return null

  const data = await res.json()
  if (data && typeof data.temp === 'number') {
    const weatherInfo: WeatherData = {
      temp: data.temp,
      desc: data.desc || 'Clima agradável',
      icon: data.icon || '⛅',
      city: data.city || 'Minha Cidade',
    }
    try {
      sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ data: weatherInfo, timestamp: Date.now() }))
    } catch {}
    return weatherInfo
  }

  return null
}

export function useWeatherGeo() {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [weatherLoading, setWeatherLoading] = useState(false)

  const fetchWeather = useCallback(async (force = false) => {
    if (!force) {
      const cached = readWeatherCache()
      if (cached) {
        setWeather(cached)
        return
      }
    }

    setWeatherLoading(true)
    try {
      const info = await resolveWeatherFromApi()
      if (info) setWeather(info)
    } catch (err) {
      console.warn('[closet] Erro ao buscar clima em tempo real:', err)
    } finally {
      setWeatherLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    async function init() {
      const cached = readWeatherCache()
      if (cached) {
        await Promise.resolve()
        if (active) setWeather(cached)
        return
      }

      await Promise.resolve()
      if (!active) return
      setWeatherLoading(true)
      try {
        const info = await resolveWeatherFromApi()
        if (active && info) setWeather(info)
      } catch (err) {
        console.warn('[closet] Erro ao buscar clima em tempo real:', err)
      } finally {
        if (active) setWeatherLoading(false)
      }
    }

    void init()
    return () => {
      active = false
    }
  }, [])

  return {
    weather,
    weatherLoading,
    fetchWeather,
  }
}
