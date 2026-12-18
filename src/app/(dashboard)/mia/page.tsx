'use client'

import { Fragment, useState, useEffect, useRef, useSyncExternalStore } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import TrialExpiredModal from '@/components/ui/TrialExpiredModal'
import MiaLookCard from '@/components/mia/MiaLookCard'
import MiaAnchorPickerModal from '@/components/mia/MiaAnchorPickerModal'
import MiaWeatherModal from '@/components/mia/MiaWeatherModal'
import {
  clearAnchorPiecesInStorage,
  MAX_ANCHOR_PIECES,
  readAnchorPieces,
  removeAnchorPieceFromStorage,
  toAnchorPiece,
  writeAnchorPieces,
  type AnchorPiece,
} from '@/lib/anchor-pieces'
import {
  parseMiaMessageBlocks,
  type MiaInlineSegment,
  type MiaLookItem,
} from '@/lib/mia-chat-format'
import {
  appendSuggestedPieceIdsToHistoryContent,
  MAX_HISTORY_CHARS,
  MAX_HISTORY_MESSAGES,
} from '@/lib/mia-chat-diversity'
import {
  buildMiaChatRequestPayload,
  buildQuickActionMessage,
  buildTodayQuickActionLabel,
  formatCustomWeatherContext,
  OCCASION_FILTERS,
  readWeatherOverride,
  shouldSendAnchorPieces,
  shouldSendOccasionFilter,
  writeWeatherOverride,
  type MiaOccasionFilter,
  type MiaWeatherState,
  type PickerClosetPiece,
} from '@/lib/mia-filters'
import '../../mia.css'

interface WishlistCard {
  name: string
  category: string
  color: string
  priority: 'high' | 'medium' | 'low'
  reason?: string
}

const emptySubscribe = () => () => {}

interface Message {
  role: 'mia' | 'user'
  content: string
  outfits?: MiaLookItem[] | null
  wishlist?: WishlistCard[] | null
  time: string
}

interface SendMessageOptions {
  includeAnchors?: boolean
  includeOccasion?: boolean
}

function getTime() {
  return new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function renderInlineSegments(segments: MiaInlineSegment[], keyPrefix: string) {
  return segments.map((segment, index) =>
    segment.type === 'bold' ? (
      <strong key={`${keyPrefix}-${index}`}>{segment.text}</strong>
    ) : (
      <Fragment key={`${keyPrefix}-${index}`}>{segment.text}</Fragment>
    )
  )
}

function MiaFormattedMessage({ content }: { content: string }) {
  const blocks = parseMiaMessageBlocks(content)
  if (blocks.length === 0) {
    return <p className="mia-msg-paragraph">{content}</p>
  }

  return (
    <div className="mia-msg-content">
      {blocks.map((block, blockIndex) => {
        if (block.type === 'divider') {
          return <hr key={`div-${blockIndex}`} className="mia-msg-divider" />
        }
        if (block.type === 'heading') {
          return (
            <div key={`h-${blockIndex}`} className="mia-msg-heading">
              {renderInlineSegments(block.segments, `h-${blockIndex}`)}
            </div>
          )
        }
        return (
          <p key={`p-${blockIndex}`} className="mia-msg-paragraph">
            {block.lines.map((line, lineIndex) => (
              <Fragment key={`l-${blockIndex}-${lineIndex}`}>
                {lineIndex > 0 && <br />}
                {renderInlineSegments(line, `p-${blockIndex}-${lineIndex}`)}
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}

export default function MiaPage() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const supabase = createClient()
  const router = useRouter()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const autoMessageSent = useRef(false)

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [weather, setWeather] = useState<MiaWeatherState | null>(null)
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [savedOutfitIds, setSavedOutfitIds] = useState<Set<string>>(new Set())
  const [savingOutfitIds, setSavingOutfitIds] = useState<Set<string>>(new Set())
  const savingOutfitKeysRef = useRef<Set<string>>(new Set())
  const [savedWishlistIds, setSavedWishlistIds] = useState<Set<string>>(new Set())
  const [savingWishlistIds, setSavingWishlistIds] = useState<Set<string>>(new Set())
  const savingWishlistKeysRef = useRef<Set<string>>(new Set())
  const [showTrialExpired, setShowTrialExpired] = useState(false)
  const [anchorPieces, setAnchorPieces] = useState<AnchorPiece[]>(() => readAnchorPieces())

  const [closetPieces, setClosetPieces] = useState<PickerClosetPiece[]>([])
  const [loadingClosetPieces, setLoadingClosetPieces] = useState(true)
  const [anchorPickerOpen, setAnchorPickerOpen] = useState(false)
  const [weatherModalOpen, setWeatherModalOpen] = useState(false)
  const [restoringWeather, setRestoringWeather] = useState(false)
  const [selectedOccasion, setSelectedOccasion] = useState<MiaOccasionFilter | null>(null)

  async function detectLocalWeather(fallbackToIp = false): Promise<{
    weather: MiaWeatherState | null
    coords: { lat: number; lon: number } | null
  }> {
    let resolvedCoords: { lat: number; lon: number } | null = null
    try {
      if (typeof window !== 'undefined' && 'geolocation' in navigator) {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
        })
        resolvedCoords = {
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        }
      }
    } catch {
      resolvedCoords = null
    }

    if (!resolvedCoords && !fallbackToIp) {
      return { weather: null, coords: null }
    }

    try {
      const url = resolvedCoords
        ? `/api/weather?lat=${resolvedCoords.lat}&lon=${resolvedCoords.lon}`
        : '/api/weather'
      const res = await fetch(url)
      if (!res.ok) return { weather: null, coords: resolvedCoords }
      const data = await res.json()
      if (typeof data?.temp !== 'number') {
        return { weather: null, coords: resolvedCoords }
      }
      return {
        weather: {
          temp: Math.round(data.temp),
          desc: data.desc || 'Clima atual',
          icon: data.icon || '⛅',
          city: data.city || null,
          lat: resolvedCoords?.lat ?? (typeof data.lat === 'number' ? data.lat : null),
          lon: resolvedCoords?.lon ?? (typeof data.lon === 'number' ? data.lon : null),
          source: 'auto',
        },
        coords: resolvedCoords,
      }
    } catch {
      return { weather: null, coords: resolvedCoords }
    }
  }

  async function loadProfileAndWeather() {
    setLoadingClosetPieces(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoadingClosetPieces(false)
      router.push('/login')
      return
    }

    const [profileRes, piecesRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('name, style, height, weight')
        .eq('id', user.id)
        .single(),
      supabase
        .from('pieces')
        .select('id, name, category, color, color_secondary, brand, photo_url')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
    ])

    const profileData = profileRes.data
    const userPieces = (piecesRes.data ?? []) as PickerClosetPiece[]
    setClosetPieces(userPieces)
    setLoadingClosetPieces(false)

    const currentAnchors = readAnchorPieces()
    const incompleteIds = currentAnchors
      .filter((a) => a.id && (!a.name || !a.category))
      .map((a) => a.id)

    if (incompleteIds.length > 0) {
      const fetchedMap = new Map(userPieces.map((p) => [p.id, toAnchorPiece(p)]))
      const enriched = currentAnchors
        .map((a) => (a.name && a.category ? a : fetchedMap.get(a.id) ?? null))
        .filter((a): a is AnchorPiece => a !== null)

      const saved = writeAnchorPieces(enriched)
      setAnchorPieces(saved)
    } else if (currentAnchors.length !== anchorPieces.length) {
      setAnchorPieces(currentAnchors)
    }

    // Busca clima (respeitando ajuste manual/cidade salvo na sessão)
    const overrideWeather = readWeatherOverride()
    let weatherData: MiaWeatherState | null = overrideWeather
    if (overrideWeather) {
      setWeather(overrideWeather)
      setCoords(
        overrideWeather.lat != null && overrideWeather.lon != null
          ? { lat: overrideWeather.lat, lon: overrideWeather.lon }
          : null
      )
    } else {
      const detected = await detectLocalWeather(false)
      weatherData = detected.weather
      setWeather(detected.weather)
      setCoords(detected.coords)
    }

    // Mensagem de boas vindas
    const name = profileData?.name?.split(' ')[0] || 'você'
    const weatherMsg = weatherData
      ? `Tô vendo que tá ${weatherData.temp}°C${weatherData.city ? ` em ${weatherData.city}` : ''} agora. `
      : ''

    setMessages([{
      role: 'mia',
      content: `Oi, ${name}! 👋 Sou a Mia, sua stylist pessoal.

${weatherMsg}Já dei uma olhadinha no seu closet e tenho várias ideias pra você. O que a gente monta hoje? 🌟`,
      time: getTime(),
    }])
  }

  // Carrega perfil, peças e clima ao montar
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProfileAndWeather()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Scroll automático para última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function fetchFutureWeather(date: string, hour: number): Promise<MiaWeatherState | null> {
    if (!coords) return null
    try {
      const res = await fetch(
        `/api/weather?lat=${coords.lat}&lon=${coords.lon}&date=${date}&hour=${hour}`
      )
      if (!res.ok) return null
      const data = await res.json()
      if (typeof data?.temp !== 'number') return null
      return {
        temp: Math.round(data.temp),
        desc: data.desc || 'Clima previsto',
        icon: data.icon || '⛅',
        city: data.city || weather?.city || null,
        lat: coords.lat,
        lon: coords.lon,
        source: weather?.source ?? 'auto',
      }
    } catch {
      return null
    }
  }

  function handleApplyWeather(nextWeather: MiaWeatherState) {
    setWeather(nextWeather)
    writeWeatherOverride(nextWeather)
    setCoords(
      nextWeather.lat != null && nextWeather.lon != null
        ? { lat: nextWeather.lat, lon: nextWeather.lon }
        : null
    )
  }

  async function handleRestoreLocalWeather() {
    setRestoringWeather(true)
    try {
      writeWeatherOverride(null)
      const detected = await detectLocalWeather(true)
      setWeather(detected.weather)
      setCoords(detected.coords)
    } finally {
      setRestoringWeather(false)
    }
  }

  async function sendMessage(text: string, options?: SendMessageOptions) {
    if (!text.trim() || loading) return

    const includeAnchors = options?.includeAnchors ?? true
    const includeOccasion = options?.includeOccasion ?? true

    const userMessage: Message = {
      role: 'user',
      content: text.trim(),
      time: getTime(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    const history = messages
      .slice(1)
      .slice(-MAX_HISTORY_MESSAGES)
      .map(m => ({
        role: (m.role === 'mia' ? 'assistant' : 'user') as 'user' | 'assistant',
        content:
          m.role === 'mia'
            ? appendSuggestedPieceIdsToHistoryContent(m.content, m.outfits)
            : m.content.slice(0, MAX_HISTORY_CHARS),
      }))

    try {
      // PASSO 1 — Pré-chamada leve para extrair data se houver (ignorada em clima manual)
      let activeWeather = weather
      let weatherContext: string | null = formatCustomWeatherContext(weather)

      if (coords && weather?.source !== 'manual') {
        try {
          const dateRes = await fetch('/api/mia/extract-date', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text.trim(), history }),
          })

          if (dateRes.ok) {
            const dateData = await dateRes.json()

            if (dateData.event_date && dateData.event_hour != null) {
              const futureWeather = await fetchFutureWeather(
                dateData.event_date,
                dateData.event_hour
              )

              if (futureWeather) {
                activeWeather = futureWeather
                const cityPart = futureWeather.city ? ` em ${futureWeather.city}` : ''
                weatherContext = `Clima previsto${cityPart} para ${dateData.event_date} às ${dateData.event_hour}h: ${futureWeather.temp}°C, ${futureWeather.desc}`
              }
            }
          }
        } catch {
          activeWeather = weather
          weatherContext = formatCustomWeatherContext(weather)
        }
      }

      const payload = buildMiaChatRequestPayload({
        message: text.trim(),
        history,
        weather: activeWeather,
        weatherContext,
        anchorPieces,
        occasion: selectedOccasion,
        includeAnchors,
        includeOccasion,
      })

      // PASSO 2 — Chamada principal com clima correto e isolamento de âncoras quando aplicável
      const res = await fetch('/api/mia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      // Verifica rate limit antes de parsear
      if (res.status === 429 || res.status === 403) {
        const errorData = await res.json()
        if (errorData.code === 'TRIAL_EXPIRED') {
          setShowTrialExpired(true)
          setLoading(false)
          return
        }
        setMessages(prev => [...prev, {
          role: 'mia',
          content: errorData.error || 'Você atingiu o limite do plano Free. Faça upgrade para o Pro para continuar usando a Mia sem limites! 🚀',
          time: getTime(),
        }])
        setLoading(false)
        return
      }

      const data = await res.json()
      if (data.error) throw new Error(data.error)

      setMessages(prev => [...prev, {
        role: 'mia',
        content: data.message,
        outfits: data.outfits || null,
        wishlist: data.wishlist || null,
        time: getTime(),
      }])
      setTimeout(() => inputRef.current?.focus(), 100)
    } catch {
      setMessages(prev => [...prev, {
        role: 'mia',
        content: 'Ops, tive um probleminha aqui! 😅 Pode repetir?',
        time: getTime(),
      }])
    }

    setLoading(false)
  }

  useEffect(() => {
    if (autoMessageSent.current || messages.length === 0 || loading) return
    const autoMsg = sessionStorage.getItem('mia_auto_message')
    if (!autoMsg) return
    sessionStorage.removeItem('mia_auto_message')
    autoMessageSent.current = true
    // eslint-disable-next-line react-hooks/set-state-in-effect
    sendMessage(autoMsg)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, loading])

  async function handleSaveOutfit(outfit: MiaLookItem, msgIndex: number, outfitIndex: number) {
    const saveKey = `${msgIndex}-${outfitIndex}`
    if (savedOutfitIds.has(saveKey) || savingOutfitKeysRef.current.has(saveKey)) return

    savingOutfitKeysRef.current.add(saveKey)
    setSavingOutfitIds(prev => new Set(prev).add(saveKey))

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const resolvedPieceIds =
        outfit.pieces && outfit.pieces.length > 0
          ? outfit.pieces.map((p) => p.id)
          : outfit.piece_ids || []

      const { error } = await supabase.from('outfits').insert({
        user_id: user.id,
        name: outfit.name,
        subtitle: outfit.subtitle ?? null,
        style_tags: outfit.style_tags || [],
        occasion_tags: [],
        period: outfit.period || 'dia',
        occasion: outfit.occasion || 'Dia a Dia',
        why: outfit.why ?? null,
        pieces: resolvedPieceIds,
      })

      if (error) throw error

      setSavedOutfitIds(prev => new Set(prev).add(saveKey))
    } catch {
      alert('Erro ao salvar outfit. Tente novamente.')
    } finally {
      savingOutfitKeysRef.current.delete(saveKey)
      setSavingOutfitIds(prev => {
        const next = new Set(prev)
        next.delete(saveKey)
        return next
      })
    }
  }

  async function handleSaveWishlist(item: WishlistCard, msgIndex: number, itemIndex: number) {
    const wishlistKey = `${msgIndex}-w-${itemIndex}`
    if (savedWishlistIds.has(wishlistKey) || savingWishlistKeysRef.current.has(wishlistKey)) return

    savingWishlistKeysRef.current.add(wishlistKey)
    setSavingWishlistIds(prev => new Set(prev).add(wishlistKey))

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { error } = await supabase
        .from('wishlist_items')
        .insert({
          user_id: user.id,
          name: item.name,
          category: item.category,
          color: item.color,
          reason: item.reason,
          priority: item.priority,
          purchased: false,
        })

      if (error) throw error

      setSavedWishlistIds(prev => new Set(prev).add(wishlistKey))
    } catch {
      alert('Erro ao salvar na wishlist. Tente novamente.')
    } finally {
      savingWishlistKeysRef.current.delete(wishlistKey)
      setSavingWishlistIds(prev => {
        const next = new Set(prev)
        next.delete(wishlistKey)
        return next
      })
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  function handleQuickActionClick(actionKey: 'today' | 'buy' | 'tip') {
    const prompt = buildQuickActionMessage(actionKey, selectedOccasion)
    sendMessage(prompt, {
      includeAnchors: shouldSendAnchorPieces(actionKey),
      includeOccasion: shouldSendOccasionFilter(actionKey),
    })
    setTimeout(() => inputRef.current?.focus(), 100)
  }

  const todayLabel = buildTodayQuickActionLabel(
    mounted ? anchorPieces.length : 0,
    selectedOccasion
  )
  const anchorButtonLabel =
    mounted && anchorPieces.length > 0
      ? `✦ Âncoras (${anchorPieces.length}/${MAX_ANCHOR_PIECES})`
      : '✦ Peça âncora'

  return (
    <div className="mia-page">

      {/* Header */}
      <div className="mia-header">
        <div className="mia-header-left">
          <div className="mia-header-avatar">
            ✦
            <span className="mia-status-dot" aria-hidden="true" />
          </div>
          <div className="mia-header-info">
            <div className="mia-header-name">Mia</div>
            <div className="mia-header-sub">Sua stylist pessoal</div>
          </div>
        </div>
        <button
          type="button"
          className={`mia-temp-badge mia-temp-btn${
            weather?.source === 'manual' || weather?.source === 'city' ? ' is-custom' : ''
          }`}
          onClick={() => setWeatherModalOpen(true)}
          aria-label="Ajustar cidade ou clima"
          title="Clique para alterar cidade ou temperatura manualmente"
        >
          <span className="mia-temp-dot" aria-hidden="true" />
          <span className="mia-temp-text">
            {weather
              ? `${weather.icon} ${weather.temp}°C${weather.city ? ` · ${weather.city}` : ''}`
              : '📍 Definir clima'}
          </span>
          <span className="mia-temp-edit" aria-hidden="true">✎</span>
        </button>
      </div>

      {/* Ações rápidas */}
      <div className="mia-quick-actions">
        <button
          type="button"
          className="mia-qa-chip mia-qa-chip--primary"
          onClick={() => handleQuickActionClick('today')}
          disabled={loading}
        >
          {todayLabel}
        </button>

        <button
          type="button"
          className={`mia-qa-chip${mounted && anchorPieces.length > 0 ? ' is-active' : ''}`}
          onClick={() => setAnchorPickerOpen(true)}
          disabled={loading}
        >
          {anchorButtonLabel}
        </button>

        <button
          type="button"
          className="mia-qa-chip"
          onClick={() => handleQuickActionClick('buy')}
          disabled={loading}
        >
          🛍️ O que comprar?
        </button>

        <button
          type="button"
          className="mia-qa-chip"
          onClick={() => handleQuickActionClick('tip')}
          disabled={loading}
        >
          💡 Dica de moda
        </button>
      </div>

      {/* Filtros rápidos de ocasião */}
      <div className="mia-occasion-bar" role="region" aria-label="Filtro rápido de ocasião">
        <span className="mia-occasion-label">Ocasião</span>
        <div className="mia-occasion-chips">
          {OCCASION_FILTERS.map((occasion) => {
            const isSelected = selectedOccasion === occasion
            return (
              <button
                key={occasion}
                type="button"
                aria-pressed={isSelected}
                className={`mia-occasion-chip${isSelected ? ' active' : ''}`}
                onClick={() =>
                  setSelectedOccasion((prev) => (prev === occasion ? null : occasion))
                }
                disabled={loading}
              >
                {occasion}
              </button>
            )
          })}
        </div>
      </div>

      {/* Mensagens */}
      <div className="mia-messages">
        {messages.map((msg, msgIndex) => {
          if (msg.role === 'user') {
            return (
              <div key={msgIndex} className="user-msg-row">
                <div className="user-bubble">
                  <p>{msg.content}</p>
                </div>
              </div>
            )
          }

          const hasOutfits = Boolean(msg.outfits && msg.outfits.length > 0)
          const lookGridCount = msg.outfits ? Math.min(msg.outfits.length, 3) : 0

          return (
            <div
              key={msgIndex}
              className={`mia-msg-row${hasOutfits ? ' mia-msg-row--with-looks' : ''}`}
            >
              <div className="mia-msg-avatar">✦</div>
              <div className="mia-msg-col">
                <div className="mia-bubble">
                  <MiaFormattedMessage content={msg.content} />

                  {/* Cards de wishlist dentro da mensagem */}
                  {msg.wishlist && msg.wishlist.map((item: WishlistCard, itemIndex: number) => {
                    const wishlistKey = `${msgIndex}-w-${itemIndex}`
                    const isWishlistSaved = savedWishlistIds.has(wishlistKey)
                    const isWishlistSaving = savingWishlistIds.has(wishlistKey)
                    return (
                      <div key={itemIndex} className={`mia-outfit-card mia-wishlist-card${itemIndex === 0 ? ' mia-wishlist-card--first' : ''}`}>
                        <div className="mia-outfit-body mia-wishlist-body">
                          <div className="mia-wishlist-priority">
                            {item.priority === 'high' ? '⭐ Essencial' :
                             item.priority === 'medium' ? '👍 Recomendado' : '✨ Nice to have'}
                          </div>
                          <div className="mia-outfit-card-name">{item.name}</div>
                          <div className="mia-outfit-card-desc">{item.category} · {item.color}</div>
                          <div className="mia-wishlist-reason">
                            {item.reason}
                          </div>
                          <button
                            key={`${msgIndex}-wishlist-${itemIndex}`}
                            className={`mia-outfit-card-save ${isWishlistSaved ? 'saved' : ''}`}
                            disabled={isWishlistSaved || isWishlistSaving}
                            onClick={() => handleSaveWishlist(item, msgIndex, itemIndex)}
                          >
                            {isWishlistSaved
                              ? '✓ Salvo na Wishlist'
                              : isWishlistSaving
                                ? 'Salvando...'
                                : '♡ Salvar na Wishlist'}
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Grid responsivo com os looks sugeridos (1 a 3 cards) */}
                {hasOutfits && msg.outfits && (
                  <div className={`mia-looks-grid mia-looks-grid--${lookGridCount}`}>
                    {msg.outfits.map((outfit, outfitIndex) => {
                      const outfitKey = `${msgIndex}-${outfitIndex}`
                      return (
                        <MiaLookCard
                          key={outfitKey}
                          outfit={outfit}
                          lookIndex={outfitIndex}
                          totalLooks={msg.outfits!.length}
                          isSaved={savedOutfitIds.has(outfitKey)}
                          isSaving={savingOutfitIds.has(outfitKey)}
                          onSave={() => handleSaveOutfit(outfit, msgIndex, outfitIndex)}
                        />
                      )
                    })}
                  </div>
                )}

                <span className="mia-bubble-time">{msg.time}</span>
              </div>
            </div>
          )
        })}

        {/* Typing indicator */}
        {loading && (
          <div className="mia-msg-row">
            <div className="mia-msg-avatar">✦</div>
            <div className="mia-typing-bubble">
              <div className="typing-dot" />
              <div className="typing-dot" />
              <div className="typing-dot" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Peças âncora ativas logo acima do campo de texto */}
      {mounted && anchorPieces.length > 0 && (
        <div className="mia-anchor-bar" role="region" aria-label="Peças âncora selecionadas">
          <div className="mia-anchor-bar-header">
            <span className="mia-anchor-bar-title">
              📌 {anchorPieces.length === 1 ? 'Peça âncora (1/2)' : 'Peças âncora (2/2)'}
            </span>
            <div className="mia-anchor-bar-actions">
              <button
                type="button"
                className="mia-anchor-manage"
                onClick={() => setAnchorPickerOpen(true)}
              >
                {anchorPieces.length < MAX_ANCHOR_PIECES ? '+ Adicionar' : 'Trocar'}
              </button>
              <button
                type="button"
                className="mia-anchor-clear"
                onClick={() => setAnchorPieces(clearAnchorPiecesInStorage())}
              >
                Limpar
              </button>
            </div>
          </div>
          <div className="mia-anchor-chips">
            {anchorPieces.map((piece) => (
              <div key={piece.id} className="mia-anchor-chip">
                <div className="mia-anchor-photo">
                  {piece.photo_url ? (
                    <Image
                      src={piece.photo_url}
                      alt={piece.name || 'Peça âncora'}
                      fill
                      sizes="28px"
                      className="mia-anchor-img"
                      style={{ objectFit: 'cover' }}
                    />
                  ) : (
                    <span className="mia-anchor-placeholder" aria-hidden="true">👕</span>
                  )}
                </div>
                <div className="mia-anchor-info">
                  <div className="mia-anchor-name" title={piece.name || 'Peça selecionada'}>
                    {piece.name || 'Peça selecionada'}
                  </div>
                </div>
                <button
                  type="button"
                  className="mia-anchor-remove"
                  aria-label={`Remover ${piece.name || 'peça âncora'}`}
                  onClick={() => setAnchorPieces(removeAnchorPieceFromStorage(piece.id))}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="mia-input-wrap">
        <textarea
          ref={inputRef}
          className="mia-input"
          maxLength={2000}
          placeholder="Fala com a Mia..."
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            e.target.style.height = 'auto'
            e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px'
          }}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={loading}
        />
        <button
          className="mia-send-btn"
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || loading}
        >
          →
        </button>
      </div>

      {anchorPickerOpen && (
        <MiaAnchorPickerModal
          isOpen={anchorPickerOpen}
          onClose={() => setAnchorPickerOpen(false)}
          pieces={closetPieces}
          loadingPieces={loadingClosetPieces}
          anchorPieces={anchorPieces}
          onAnchorsChange={setAnchorPieces}
        />
      )}

      {weatherModalOpen && (
        <MiaWeatherModal
          isOpen={weatherModalOpen}
          onClose={() => setWeatherModalOpen(false)}
          weather={weather}
          restoringLocal={restoringWeather}
          onApplyWeather={handleApplyWeather}
          onRestoreLocalWeather={handleRestoreLocalWeather}
        />
      )}

      <TrialExpiredModal
        isOpen={showTrialExpired}
        onClose={() => setShowTrialExpired(false)}
      />

    </div>
  )
}
