'use client'

import { useEffect, useState } from 'react'
import {
  createManualWeatherState,
  MANUAL_WEATHER_CONDITIONS,
  parseManualTempInput,
  type MiaWeatherState,
} from '@/lib/mia-filters'

interface MiaWeatherModalProps {
  isOpen: boolean
  onClose: () => void
  weather: MiaWeatherState | null
  restoringLocal: boolean
  onApplyWeather: (nextWeather: MiaWeatherState) => void
  onRestoreLocalWeather: () => Promise<void>
}

export default function MiaWeatherModal({
  isOpen,
  onClose,
  weather,
  restoringLocal,
  onApplyWeather,
  onRestoreLocalWeather,
}: MiaWeatherModalProps) {
  const [cityQuery, setCityQuery] = useState('')
  const [searchingCity, setSearchingCity] = useState(false)
  const [cityError, setCityError] = useState<string | null>(null)

  const [manualTemp, setManualTemp] = useState(() =>
    weather ? String(weather.temp) : '22'
  )
  const [manualCity, setManualCity] = useState(() => weather?.city || '')
  const [manualConditionId, setManualConditionId] = useState<string>(
    MANUAL_WEATHER_CONDITIONS[0].id
  )
  const [manualError, setManualError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  async function handleCitySearch(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = cityQuery.trim()
    if (!trimmed) {
      setCityError('Informe o nome de uma cidade para buscar.')
      return
    }

    setSearchingCity(true)
    setCityError(null)

    try {
      const res = await fetch(`/api/weather?city=${encodeURIComponent(trimmed)}`)
      const data = await res.json().catch(() => ({}))

      if (!res.ok || typeof data.temp !== 'number') {
        setCityError(
          data.error ||
            'Não encontramos essa cidade. Você pode definir a temperatura manualmente abaixo.'
        )
        return
      }

      onApplyWeather({
        temp: Math.round(data.temp),
        desc: data.desc || 'Clima atual',
        icon: data.icon || '⛅',
        city: data.city || trimmed,
        lat: typeof data.lat === 'number' ? data.lat : null,
        lon: typeof data.lon === 'number' ? data.lon : null,
        source: 'city',
      })
      onClose()
    } catch {
      setCityError(
        'Não foi possível buscar a previsão agora. Defina a temperatura manualmente abaixo.'
      )
    } finally {
      setSearchingCity(false)
    }
  }

  function handleApplyManual(e: React.FormEvent) {
    e.preventDefault()
    const parsedTemp = parseManualTempInput(manualTemp)
    if (parsedTemp === null) {
      setManualError('Informe uma temperatura válida em °C (ex.: 18).')
      return
    }

    setManualError(null)
    onApplyWeather(
      createManualWeatherState({
        temp: parsedTemp,
        conditionId: manualConditionId,
        city: manualCity,
      })
    )
    onClose()
  }

  async function handleRestore() {
    setCityError(null)
    setManualError(null)
    await onRestoreLocalWeather()
    onClose()
  }

  const sourceLabel =
    weather?.source === 'manual'
      ? 'Ajuste manual'
      : weather?.source === 'city'
        ? 'Cidade selecionada'
        : 'Clima local'

  return (
    <div
      className="mia-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mia-weather-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="mia-modal-sheet mia-weather-modal">
        <div className="mia-modal-header">
          <div>
            <h2 id="mia-weather-modal-title" className="mia-modal-title">
              Clima para os looks
            </h2>
            <p className="mia-modal-sub">
              Busque uma cidade ou defina temperatura e condição para viagem ou sem GPS.
            </p>
          </div>
          <button
            type="button"
            className="mia-modal-close"
            onClick={onClose}
            aria-label="Fechar ajuste de clima"
          >
            ✕
          </button>
        </div>

        <div className="mia-weather-body">
          {weather && (
            <div className="mia-weather-current">
              <span className="mia-weather-current-main">
                {weather.icon} {weather.temp}°C · {weather.desc}
                {weather.city ? ` (${weather.city})` : ''}
              </span>
              <span className="mia-weather-source-tag">{sourceLabel}</span>
            </div>
          )}

          {/* Busca por cidade */}
          <form className="mia-weather-section" onSubmit={handleCitySearch}>
            <label htmlFor="mia-weather-city-input" className="mia-weather-label">
              Buscar cidade
            </label>
            <div className="mia-weather-city-row">
              <input
                id="mia-weather-city-input"
                type="text"
                className="mia-weather-input"
                value={cityQuery}
                onChange={(e) => {
                  setCityQuery(e.target.value)
                  if (cityError) setCityError(null)
                }}
                placeholder="Ex.: Campos do Jordão, Lisboa..."
                disabled={searchingCity || restoringLocal}
              />
              <button
                type="submit"
                className="mia-weather-search-btn"
                disabled={searchingCity || restoringLocal}
              >
                {searchingCity ? 'Buscando...' : 'Buscar'}
              </button>
            </div>
            {cityError && (
              <p className="mia-weather-error" role="alert">
                {cityError}
              </p>
            )}
          </form>

          <div className="mia-weather-divider">
            <span>ou definir manualmente</span>
          </div>

          {/* Ajuste manual */}
          <form className="mia-weather-section" onSubmit={handleApplyManual}>
            <div className="mia-weather-manual-grid">
              <div className="mia-weather-field">
                <label htmlFor="mia-weather-temp-input" className="mia-weather-label">
                  Temperatura (°C)
                </label>
                <input
                  id="mia-weather-temp-input"
                  type="number"
                  inputMode="numeric"
                  min={-20}
                  max={50}
                  className="mia-weather-input"
                  value={manualTemp}
                  onChange={(e) => {
                    setManualTemp(e.target.value)
                    if (manualError) setManualError(null)
                  }}
                  placeholder="22"
                />
              </div>

              <div className="mia-weather-field">
                <label htmlFor="mia-weather-place-input" className="mia-weather-label">
                  Destino (opcional)
                </label>
                <input
                  id="mia-weather-place-input"
                  type="text"
                  maxLength={80}
                  className="mia-weather-input"
                  value={manualCity}
                  onChange={(e) => setManualCity(e.target.value)}
                  placeholder="Ex.: Viagem serra"
                />
              </div>
            </div>

            <div className="mia-weather-field">
              <span className="mia-weather-label">Condição</span>
              <div className="mia-weather-conditions">
                {MANUAL_WEATHER_CONDITIONS.map((cond) => (
                  <button
                    key={cond.id}
                    type="button"
                    aria-pressed={manualConditionId === cond.id}
                    className={`mia-weather-cond-chip${
                      manualConditionId === cond.id ? ' active' : ''
                    }`}
                    onClick={() => setManualConditionId(cond.id)}
                  >
                    <span>{cond.icon}</span>
                    <span>{cond.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {manualError && (
              <p className="mia-weather-error" role="alert">
                {manualError}
              </p>
            )}

            <button
              type="submit"
              className="mia-modal-primary-btn"
              disabled={searchingCity || restoringLocal}
            >
              Aplicar clima manual
            </button>
          </form>
        </div>

        <div className="mia-modal-footer mia-weather-footer">
          <button
            type="button"
            className="mia-weather-restore-btn"
            onClick={handleRestore}
            disabled={restoringLocal || searchingCity}
          >
            {restoringLocal
              ? 'Obtendo clima local...'
              : '📍 Restaurar clima local (GPS / automático)'}
          </button>
        </div>
      </div>
    </div>
  )
}
