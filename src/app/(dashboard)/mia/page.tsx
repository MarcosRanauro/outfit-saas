'use client'

import { Fragment, useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import TrialExpiredModal from '@/components/ui/TrialExpiredModal'
import MiaLookCard from '@/components/mia/MiaLookCard'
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
import '../../mia.css'

interface WishlistCard {
  name: string
  category: string
  color: string
  priority: 'high' | 'medium' | 'low'
  reason?: string
}

interface AnchorPiece {
  id: string
  name?: string
  category?: string
  color?: string | null
  brand?: string | null
  photo_url?: string | null
}

interface Message {
  role: 'mia' | 'user'
  content: string
  outfits?: MiaLookItem[] | null
  wishlist?: WishlistCard[] | null
  time: string
}

interface Weather {
  temp: number
  desc: string
  icon: string
}

const QUICK_ACTIONS = [
  { label: '🌤 Outfit de hoje', message: 'Me monta um outfit para hoje' },
  { label: '📅 Para um evento', message: 'Preciso de um look para um evento especial' },
  { label: '🛍 O que comprar?', message: 'O que está faltando no meu closet?' },
  { label: '✦ Peça âncora', message: 'Quero montar um look em torno de uma peça específica' },
  { label: '💬 Dica de moda', message: 'Me dá uma dica de moda para o meu estilo' },
]

function getTime() {
  return new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit', minute: '2-digit'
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
  const supabase = createClient()
  const router = useRouter()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const autoMessageSent = useRef(false)

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [weather, setWeather] = useState<Weather | null>(null)
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [savedOutfitIds, setSavedOutfitIds] = useState<Set<string>>(new Set())
  const [savingOutfitIds, setSavingOutfitIds] = useState<Set<string>>(new Set())
  const savingOutfitKeysRef = useRef<Set<string>>(new Set())
  const [savedWishlistIds, setSavedWishlistIds] = useState<Set<string>>(new Set())
  const [savingWishlistIds, setSavingWishlistIds] = useState<Set<string>>(new Set())
  const savingWishlistKeysRef = useRef<Set<string>>(new Set())
  const [showTrialExpired, setShowTrialExpired] = useState(false)
  const [anchorPiece, setAnchorPiece] = useState<AnchorPiece | null>(() => {
    if (typeof window === 'undefined') return null
    try {
      const saved = sessionStorage.getItem('anchor_piece')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  async function loadProfileAndWeather() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const { data: profileData } = await supabase
      .from('profiles')
      .select('name, style, height, weight')
      .eq('id', user.id)
      .single()

    if (anchorPiece?.id && (!anchorPiece.name || !anchorPiece.category)) {
      const { data: fullPiece } = await supabase
        .from('pieces')
        .select('id, name, category, color, brand, photo_url')
        .eq('id', anchorPiece.id)
        .eq('user_id', user.id)
        .maybeSingle()

      if (fullPiece) {
        setAnchorPiece(fullPiece)
        try {
          sessionStorage.setItem('anchor_piece', JSON.stringify(fullPiece))
        } catch {}
      }
    }

    // Busca clima
    let weatherData = null
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
      })
      const { latitude: lat, longitude: lon } = position.coords
      setCoords({ lat, lon })
      const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`)
      if (res.ok) weatherData = await res.json()
    } catch {
      // sem clima
    }
    setWeather(weatherData)

    // Mensagem de boas vindas
    const name = profileData?.name?.split(' ')[0] || 'você'
    const weatherMsg = weatherData
      ? `Tô vendo que tá ${weatherData.temp}°C aí agora. `
      : ''

    setMessages([{
      role: 'mia',
      content: `Oi, ${name}! 👋 Sou a Mia, sua stylist pessoal.

${weatherMsg}Já dei uma olhadinha no seu closet e tenho várias ideias pra você. O que a gente monta hoje? 🌟`,
      time: getTime(),
    }])
  }

  // Carrega perfil e clima ao montar
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProfileAndWeather()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Scroll automático para última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function fetchFutureWeather(date: string, hour: number): Promise<Weather | null> {
    if (!coords) return null
    try {
      const res = await fetch(
        `/api/weather?lat=${coords.lat}&lon=${coords.lon}&date=${date}&hour=${hour}`
      )
      if (!res.ok) return null
      return await res.json()
    } catch {
      return null
    }
  }

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return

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
        role: m.role === 'mia' ? 'assistant' : 'user',
        content:
          m.role === 'mia'
            ? appendSuggestedPieceIdsToHistoryContent(m.content, m.outfits)
            : m.content.slice(0, MAX_HISTORY_CHARS),
      }))

    try {
      // PASSO 1 — Pré-chamada leve para extrair data se houver (isolada para não abortar o envio principal)
      let activeWeather = weather
      let weatherContext: string | null = null

      if (coords) {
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
                weatherContext = `Clima previsto para ${dateData.event_date} às ${dateData.event_hour}h: ${futureWeather.temp}°C, ${futureWeather.desc}`
              }
            }
          }
        } catch {
          activeWeather = weather
          weatherContext = null
        }
      }

      // PASSO 2 — Chamada principal com clima correto
      const res = await fetch('/api/mia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text.trim(),
          history,
          weather: activeWeather,
          weatherContext,
          anchorPiece,
        }),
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
        {weather && (
          <div className="mia-temp-badge">
            <span className="mia-temp-dot" aria-hidden="true" />
            {weather.temp}°C
          </div>
        )}
      </div>

      {/* Ações rápidas */}
      <div className="mia-quick-actions">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.label}
            className="mia-qa-chip"
            onClick={() => { sendMessage(action.message); setTimeout(() => inputRef.current?.focus(), 100) }}
            disabled={loading}
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* Peça âncora */}
      {anchorPiece && (
        <div className="mia-anchor-card">
          <div className="mia-anchor-photo">
            {anchorPiece.photo_url
              ? (
                <Image
                  src={anchorPiece.photo_url}
                  alt={anchorPiece.name || 'Peça âncora'}
                  fill
                  sizes="38px"
                  className="mia-anchor-img"
                  style={{ objectFit: 'cover' }}
                />
              )
              : <span className="mia-anchor-placeholder">👕</span>
            }
          </div>
          <div className="mia-anchor-info">
            <div className="mia-anchor-label">Peça âncora</div>
            <div className="mia-anchor-name">{anchorPiece.name || 'Peça selecionada'}</div>
          </div>
          <button
            className="mia-anchor-remove"
            onClick={() => {
              setAnchorPiece(null)
              try { sessionStorage.removeItem('anchor_piece') } catch {}
            }}
          >×</button>
        </div>
      )}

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

      <TrialExpiredModal
        isOpen={showTrialExpired}
        onClose={() => setShowTrialExpired(false)}
      />

    </div>
  )
}
