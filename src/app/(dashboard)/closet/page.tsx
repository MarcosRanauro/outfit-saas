'use client'

import { useEffect, useRef, useState } from 'react'
import NextImage from 'next/image'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Piece, WishlistItem } from '@/types/app'
import { toBase64, compressPiecePhoto, moderateImage, uploadImage, MODERATION_CONTENT_MESSAGE } from '@/lib/image'
import ClosetOnboarding from '@/components/closet/ClosetOnboarding'
import ClosetTour from '@/components/closet/ClosetTour'
import WishlistSuggestionsModal, { WishlistSuggestion } from '@/components/closet/WishlistSuggestionsModal'
import WishlistSavedModal from '@/components/closet/WishlistSavedModal'
import ClosetFiltersDrawer from '@/components/closet/ClosetFiltersDrawer'
import InteractiveWardrobe from '@/components/closet/InteractiveWardrobe'
import type { ClosetViewMode } from '@/components/closet/wardrobe.types'
import ModeToggle from '@/components/ui/ModeToggle'
import TrialExpiredModal from '@/components/ui/TrialExpiredModal'
import PieceLimitModal from '@/components/closet/PieceLimitModal'
import StudioCreditsModal from '@/components/closet/StudioCreditsModal'
import { evaluateGhostCredits } from '@/lib/ghost-credits'
import { LayoutTemplate, Grid, SlidersHorizontal, RefreshCw, Search } from 'lucide-react'
import '../../closet.css'
import '../../perfil.css'
import '../../wishlist.css'

interface AiSuggestion {
  name?: string
  category?: string
  color?: string
  color_secondary?: string
  brand?: string
  fit?: string
  style_type?: string
  season?: string
  description?: string
}

const CATEGORY_GROUPS = {
  'Todos': [] as string[],
  'Roupas': [
    'Camiseta / Blusa', 'Camisa', 'Moletom',
    'Calça', 'Short / Bermuda', 'Saia', 'Vestido',
    'Macacão', 'Casaco / Jaqueta',
  ],
  'Calçados': [
    'Tênis', 'Sapato / Oxford', 'Bota', 'Sandália / Chinelo',
  ],
  'Acessórios': [
    'Acessório', 'Relógio', 'Bolsa', 'Chapéu / Boné',
  ],
}

type GroupKey = keyof typeof CATEGORY_GROUPS

interface WeatherData {
  temp: number
  desc: string
  icon: string
  city: string
}

const CABIDEIRO_CATS = ['Camiseta / Blusa', 'Camisa', 'Moletom', 'Casaco / Jaqueta', 'Vestido', 'Macacão']
const GAVETEIRO_CATS = ['Calça', 'Short / Bermuda', 'Saia']
const SAPATEIRA_CATS = ['Tênis', 'Sapato / Oxford', 'Bota', 'Sandália / Chinelo']
const ACESSORIOS_CATS = ['Acessório', 'Relógio', 'Bolsa', 'Chapéu / Boné']

type CategoryChipKey = 'all' | 'cabideiro' | 'gaveteiro' | 'sapateira' | 'acessorios' | 'anchor'

const ALL_CATEGORIES = Object.values(CATEGORY_GROUPS).flat()

const FIT_OPTIONS = ['Oversized', 'Regular', 'Slim', 'Cropped', 'A-line']
const STYLE_TYPE_OPTIONS = ['Casual', 'Social', 'Esportivo', 'Streetwear', 'Minimalista']
const SEASON_OPTIONS = ['Todas', 'Verão', 'Inverno', 'Meia estação']

type ClosetProfile = {
  plan: string | null
  name: string | null
  height: number | null
  weight: number | null
  style: string | null
  closet_tour_completed: boolean | null
  trial_ends_at: string | null
  usage_studio_generations?: number | null
  usage_reset_at?: string | null
  extra_ghost_credits?: number | null
}

function isProfileBodyIncomplete(profile: ClosetProfile): boolean {
  const heightMissing = profile.height == null || String(profile.height).trim() === ''
  const weightMissing = profile.weight == null || String(profile.weight).trim() === ''
  return heightMissing || weightMissing
}

export default function ClosetPage() {
  const router = useRouter()
  const supabase = createClient()

  // Data
  const [pieces, setPieces] = useState<Piece[]>([])
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<ClosetProfile | null>(null)
  const [userPlan, setUserPlan] = useState<string>('free')
  const [anchorPieceId, setAnchorPieceId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null
    try {
      const saved = sessionStorage.getItem('anchor_piece')
      return saved ? (JSON.parse(saved) as { id: string }).id : null
    } catch {
      return null
    }
  })
  const [showUpgradeBanner, setShowUpgradeBanner] = useState(false)

  // Layout
  const [viewMode, setViewMode] = useState<ClosetViewMode>('interactive')
  const [cols, setCols] = useState(4)
  const [showColsMenu, setShowColsMenu] = useState(false)
  const [search, setSearch] = useState('')
  const [activeGroup, setActiveGroup] = useState<GroupKey>('Todos')
  const [activeCategoryChip, setActiveCategoryChip] = useState<CategoryChipKey>('all')
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [weatherLoading, setWeatherLoading] = useState(false)

  // Filtros drawer
  const [filterOpen, setFilterOpen] = useState(false)
  const [filterCategory, setFilterCategory] = useState('')
  const [filterSeason, setFilterSeason] = useState<string[]>([])
  const [filterStyle, setFilterStyle] = useState<string[]>([])
  const [filterColor, setFilterColor] = useState<string[]>([])
  const [filterBrand, setFilterBrand] = useState<string[]>([])
  const [filterFit, setFilterFit] = useState<string[]>([])

  // Wishlist
  const [wishlistGenerating, setWishlistGenerating] = useState(false)
  const [showTrialExpired, setShowTrialExpired] = useState(false)
  const [showPieceLimitModal, setShowPieceLimitModal] = useState(false)
  const [showStudioCreditsModal, setShowStudioCreditsModal] = useState(false)
  const [wishlistSuggestions, setWishlistSuggestions] = useState<WishlistSuggestion[]>([])
  const [wishlistModalOpen, setWishlistModalOpen] = useState(false)
  const [savedSuggestionIds, setSavedSuggestionIds] = useState<number[]>([])
  const [wishlistSavedOpen, setWishlistSavedOpen] = useState(false)
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([])
  const [wishlistLoading, setWishlistLoading] = useState(false)
  const [purchasingWishlistId, setPurchasingWishlistId] = useState<string | null>(null)

  // Add modal (fluxo wishlist "Já comprei")
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Camiseta / Blusa')
  const [color, setColor] = useState('')
  const [brand, setBrand] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [aiSuggestion, setAiSuggestion] = useState<AiSuggestion | null>(null)
  const [fit, setFit] = useState('')
  const [styleType, setStyleType] = useState('')
  const [season, setSeason] = useState('')

  // Onboarding
  const [onboardingOpen, setOnboardingOpen] = useState(false)
  const [showNameField, setShowNameField] = useState(false)

  // Tour
  const [tourOpen, setTourOpen] = useState(false)
  const [tourStep, setTourStep] = useState(0)
  const [spotlightStyle, setSpotlightStyle] = useState<React.CSSProperties>({})
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({})

  const suggestBtnRef = useRef<HTMLButtonElement>(null)
  const wishlistBtnRef = useRef<HTMLButtonElement>(null)
  const fabRef = useRef<HTMLButtonElement>(null)

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const [piecesResult, profileResult] = await Promise.all([
      supabase.from('pieces').select(`
        *,
        piece_photos (
          id,
          url,
          is_cover,
          is_studio,
          sort_order
        )
      `).eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('profiles').select('plan, name, height, weight, style, closet_tour_completed, trial_ends_at, usage_studio_generations, usage_reset_at, extra_ghost_credits').eq('id', user.id).single(),
    ])

    if (piecesResult.data) setPieces(piecesResult.data)

    if (profileResult.data) {
      const p = profileResult.data
      setProfile(p)
      const dbPlan = p.plan || 'free'
      const trialEndsAt = p.trial_ends_at ? new Date(p.trial_ends_at) : null
      const isTrialActive = trialEndsAt !== null && trialEndsAt > new Date()
      const effectivePlan = dbPlan === 'pro' ? 'pro' : (isTrialActive ? 'trial' : 'expired')
      setUserPlan(effectivePlan)
    } else {
      setProfile(null)
    }

    setLoading(false)
  }

  async function fetchWeather(force = false) {
    if (!force && typeof window !== 'undefined') {
      try {
        const cached = sessionStorage.getItem('mia_closet_weather')
        if (cached) {
          const parsed = JSON.parse(cached)
          if (Date.now() - parsed.timestamp < 30 * 60 * 1000 && parsed.data) {
            setWeather(parsed.data)
            return
          }
        }
      } catch {}
    }

    setWeatherLoading(true)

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

    try {
      const url = coords ? `/api/weather?lat=${coords.lat}&lon=${coords.lon}` : '/api/weather'
      const res = await fetch(url)
      if (res.ok) {
        const data = await res.json()
        if (data && typeof data.temp === 'number') {
          const weatherInfo: WeatherData = {
            temp: data.temp,
            desc: data.desc || 'Clima agradável',
            icon: data.icon || '⛅',
            city: data.city || 'Minha Cidade',
          }
          setWeather(weatherInfo)
          try {
            sessionStorage.setItem('mia_closet_weather', JSON.stringify({ data: weatherInfo, timestamp: Date.now() }))
          } catch {}
        }
      }
    } catch (err) {
      console.warn('[closet] Erro ao buscar clima em tempo real:', err)
    } finally {
      setWeatherLoading(false)
    }
  }

  useEffect(() => {
    const saved = localStorage.getItem('mia-closet-cols')
    if (saved) {
      const parsed = parseInt(saved, 10)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if ([1, 2, 3, 4, 5].includes(parsed)) setCols(parsed)
    }
    const savedMode = localStorage.getItem('mia-closet-view-mode') as ClosetViewMode | null
    if (savedMode === 'interactive' || savedMode === 'grid') {
      setViewMode(savedMode)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData()
    fetchWeather()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (loading) return
    if (!profile) return

    if (isProfileBodyIncomplete(profile)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowNameField(!profile.name)
      setOnboardingOpen(true)
      setTourOpen(false)
    } else {
      setOnboardingOpen(false)
      if (!profile.closet_tour_completed) {
        setTourOpen(true)
      }
    }
  }, [profile, loading])

  useEffect(() => {
    if (!tourOpen) return
    const refs = [suggestBtnRef, wishlistBtnRef, fabRef]
    const el = refs[tourStep]?.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setSpotlightStyle({ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 })
    const tooltipLeft = Math.max(10, Math.min(rect.left + rect.width / 2 - 110, window.innerWidth - 230))
    setTooltipStyle({ top: rect.bottom + 14, left: tooltipLeft })
  }, [tourStep, tourOpen])

  const filteredPieces = pieces.filter(piece => {
    let matchChip = true
    if (activeCategoryChip === 'cabideiro') matchChip = CABIDEIRO_CATS.includes(piece.category)
    else if (activeCategoryChip === 'gaveteiro') matchChip = GAVETEIRO_CATS.includes(piece.category)
    else if (activeCategoryChip === 'sapateira') matchChip = SAPATEIRA_CATS.includes(piece.category)
    else if (activeCategoryChip === 'acessorios') matchChip = ACESSORIOS_CATS.includes(piece.category)
    else if (activeCategoryChip === 'anchor') matchChip = Boolean(anchorPieceId && piece.id === anchorPieceId)

    const groupCats = CATEGORY_GROUPS[activeGroup]
    const matchGroup = activeGroup === 'Todos' || groupCats.includes(piece.category)
    const matchSearch = !search ||
      piece.name.toLowerCase().includes(search.toLowerCase()) ||
      piece.category.toLowerCase().includes(search.toLowerCase()) ||
      (piece.color || '').toLowerCase().includes(search.toLowerCase()) ||
      (piece.brand || '').toLowerCase().includes(search.toLowerCase())
    const matchCategory = !filterCategory || piece.category === filterCategory
    const matchSeason = filterSeason.length === 0 ||
      filterSeason.some(s => (piece.season || '').toLowerCase().includes(s.toLowerCase()))
    const matchStyle = filterStyle.length === 0 ||
      filterStyle.some(s => (piece.style_type || '').toLowerCase().includes(s.toLowerCase()))
    const matchColor = filterColor.length === 0 ||
      filterColor.some(c => (piece.color || '').toLowerCase().includes(c.toLowerCase()))
    const matchBrand = filterBrand.length === 0 ||
      filterBrand.some(b => (piece.brand || '').toLowerCase().includes(b.toLowerCase()))
    const matchFit = filterFit.length === 0 ||
      filterFit.some(f => (piece.fit || '').toLowerCase().includes(f.toLowerCase()))
    return matchChip && matchGroup && matchSearch && matchCategory &&
      matchSeason && matchStyle && matchColor && matchBrand && matchFit
  })

  const cabideiroCount = pieces.filter(p => CABIDEIRO_CATS.includes(p.category)).length
  const gaveteiroCount = pieces.filter(p => GAVETEIRO_CATS.includes(p.category)).length
  const sapateiraCount = pieces.filter(p => SAPATEIRA_CATS.includes(p.category)).length
  const acessoriosCount = pieces.filter(p => ACESSORIOS_CATS.includes(p.category)).length
  const anchorCount = anchorPieceId ? pieces.filter(p => p.id === anchorPieceId).length : 0

  const categoryChips = [
    { key: 'all' as const, label: 'Todas', count: pieces.length },
    { key: 'cabideiro' as const, label: 'Blusas & Casacos', count: cabideiroCount },
    { key: 'gaveteiro' as const, label: 'Calças & Saias', count: gaveteiroCount },
    { key: 'sapateira' as const, label: 'Calçados', count: sapateiraCount },
    { key: 'acessorios' as const, label: 'Bolsas & Acessórios', count: acessoriosCount },
    { key: 'anchor' as const, label: '📌 Peças Âncora', count: anchorCount },
  ]

  const activeFilterCount = [
    filterCategory, ...filterSeason, ...filterStyle, ...filterColor, ...filterBrand, ...filterFit,
  ].filter(Boolean).length


  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const compressed = await compressPiecePhoto(file)
      const base64 = await toBase64(compressed)
      const moderation = await moderateImage(base64)
      if (!moderation.approved) {
        alert(moderation.message ?? MODERATION_CONTENT_MESSAGE)
        return
      }
      setPhoto(compressed)
      setPhotoPreview(URL.createObjectURL(compressed))
    } catch {
      alert('Erro ao processar a foto. Tente novamente.')
    }
  }

  async function handleAnalyze() {
    if (!photo) return
    setAnalyzing(true)
    try {
      const base64 = await toBase64(photo)
      const res = await fetch('/api/pieces/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType: 'image/jpeg' }),
      })
      const data = await res.json()
      if (!res.ok) { alert(data.error || 'Erro ao analisar a foto. Tente novamente.'); return }
      if (data.suggestion) {
        const s = data.suggestion
        if (s.name) setName(s.name)
        if (s.category) setCategory(s.category)
        if (s.color) setColor(s.color)
        if (s.brand) setBrand(s.brand)
        if (s.fit) setFit(s.fit)
        if (s.style_type) setStyleType(s.style_type)
        if (s.season) setSeason(s.season)
        setAiSuggestion(s)
      }
    } catch {
      alert('Erro ao analisar a foto. Tente novamente.')
    } finally {
      setAnalyzing(false)
    }
  }

  function resetModal() {
    setName(''); setCategory('Camiseta / Blusa'); setColor(''); setBrand('')
    setPhoto(null); setPhotoPreview(null); setFit(''); setStyleType(''); setSeason('')
    setAiSuggestion(null); setPurchasingWishlistId(null); setModalOpen(false)
  }

  async function handleSave() {
    if (!name || !category) return
    setSaving(true)
    if (userPlan === 'expired') { setShowUpgradeBanner(true); setSaving(false); resetModal(); return }
    if (userPlan !== 'pro' && pieces.length >= 20) { setShowPieceLimitModal(true); setSaving(false); resetModal(); return }
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      let photo_url = null
      if (photo) {
        const uploaded = await uploadImage(photo, 'piece')
        if (!uploaded.ok) {
          alert(uploaded.message)
          return
        }
        photo_url = uploaded.url
      }
      const { data, error } = await supabase.from('pieces').insert({
        user_id: user.id, code: `P${Date.now()}`, name, category,
        color: color || null, brand: brand || null, photo_url,
        fit: fit || null, style_type: styleType || null, season: season || null,
      }).select().single()
      if (error) throw error
      if (data) setPieces(prev => [data, ...prev])
      if (purchasingWishlistId) {
        await supabase.from('wishlist_items').delete().eq('id', purchasingWishlistId)
        setWishlistItems(prev => prev.filter(i => i.id !== purchasingWishlistId))
      }
      resetModal()
    } catch {
      alert('Erro ao salvar a peça. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  async function handleTourFinish() {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) await supabase.from('profiles').update({ closet_tour_completed: true }).eq('id', user.id)
    setTourOpen(false)
  }

  function handleTourNext() {
    if (tourStep < 2) setTourStep(prev => prev + 1)
    else handleTourFinish()
  }

  async function handleGenerateWishlist() {
    setWishlistGenerating(true)
    try {
      const res = await fetch('/api/wishlist/generate', { method: 'POST' })
      const data = await res.json()
      if (data.code === 'TRIAL_EXPIRED') {
        setShowTrialExpired(true)
        return
      }
      if (data.suggestions) { setWishlistSuggestions(data.suggestions); setSavedSuggestionIds([]); setWishlistModalOpen(true) }
    } catch {}
    finally { setWishlistGenerating(false) }
  }

  async function loadWishlistItems() {
    setWishlistLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setWishlistLoading(false); return }
    const { data } = await supabase.from('wishlist_items').select('*').eq('user_id', user.id).eq('purchased', false).order('created_at', { ascending: false })
    setWishlistItems(data || [])
    setWishlistLoading(false)
  }

  async function handleSaveToWishlist(suggestion: WishlistSuggestion, index: number) {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      await supabase.from('wishlist_items').insert({
        user_id: user.id, category: suggestion.category, name: suggestion.name,
        color: suggestion.color || null, reason: suggestion.reason, priority: suggestion.priority,
      })
      setSavedSuggestionIds(prev => [...prev, index])
    } catch (err) {
      console.error('Erro ao salvar na wishlist:', err)
      alert('Erro ao salvar. Tente novamente.')
    }
  }

  async function handleRemoveWishlistItem(id: string) {
    try {
      await supabase.from('wishlist_items').delete().eq('id', id)
      setWishlistItems(prev => prev.filter(i => i.id !== id))
    } catch (err) {
      console.error('Erro ao remover da wishlist:', err)
    }
  }

  function handleWishlistPurchased(item: WishlistItem) {
    setName(item.name); setCategory(item.category); setColor(item.color || '')
    setBrand(''); setPhoto(null); setPhotoPreview(null)
    setPurchasingWishlistId(item.id); setWishlistSavedOpen(false); setModalOpen(true)
  }

  function handleFiltersReset() {
    setFilterCategory('')
    setFilterSeason([])
    setFilterStyle([])
    setFilterColor([])
    setFilterBrand([])
    setFilterFit([])
    setActiveGroup('Todos')
    setActiveCategoryChip('all')
  }

  return (
    <>
      <div className="closet-page">
      {/* ─── 02. CONTEXT BAR (Fiel ao prototipo.html) ─── */}
      <section className="context-bar">
        <div className="context-left">
          <h1 className="page-title" id="main-view-title">
            <span>Meu Closet</span>
            <span className="count-chip" id="piece-count-badge">{pieces.length} peças</span>
          </h1>

          {/* Weather Context Pill */}
          <button
            type="button"
            className="weather-pill"
            onClick={() => fetchWeather(true)}
            title="Clique para atualizar o clima em tempo real"
            aria-label="Atualizar clima em tempo real"
            disabled={weatherLoading}
          >
            <span className="weather-dot"></span>
            <span id="weather-text">
              {weather
                ? `${weather.icon} ${weather.city} · ${weather.temp}°C · ${weather.desc}`
                : weatherLoading
                ? 'Obtendo clima ao vivo...'
                : '⛅ Carregando clima...'}
            </span>
            <RefreshCw
              size={12}
              className={weatherLoading ? 'weather-spin' : ''}
              style={{ marginLeft: 2 }}
            />
          </button>
        </div>

        <div className="context-right">
          {/* Closet View Switcher (Armário Arquitetônico vs Grid) */}
          <div className="view-mode-pill" id="closet-view-pill">
            <button
              type="button"
              className={`view-btn ${viewMode === 'interactive' ? 'active' : ''}`}
              id="btn-view-wardrobe"
              onClick={() => {
                setViewMode('interactive')
                localStorage.setItem('mia-closet-view-mode', 'interactive')
              }}
            >
              <LayoutTemplate size={14} />
              <span>Armário Tátil</span>
            </button>
            <button
              type="button"
              className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
              id="btn-view-grid"
              onClick={() => {
                setViewMode('grid')
                localStorage.setItem('mia-closet-view-mode', 'grid')
              }}
            >
              <Grid size={14} />
              <span>Visão Grid</span>
            </button>
          </div>

          <button
            ref={suggestBtnRef}
            className="closet-col-btn"
            onClick={handleGenerateWishlist}
            disabled={wishlistGenerating || pieces.length < 3}
            title={pieces.length < 3 ? 'Adicione pelo menos 3 peças para sugestões' : 'Sugerir peças com IA'}
          >
            {wishlistGenerating ? '…' : '✦'}
          </button>
          <button
            ref={wishlistBtnRef}
            className="closet-col-btn"
            onClick={() => { loadWishlistItems(); setWishlistSavedOpen(true) }}
            title="Minha Wishlist"
          >
            ♡
          </button>

          {viewMode === 'grid' && (
            <div className="closet-cols-wrap">
              <button className="closet-cols-btn" onClick={() => setShowColsMenu(p => !p)} title="Colunas do Grid">
                ⊞ ▾
              </button>
              {showColsMenu && (
                <>
                  <div className="closet-cols-backdrop" onClick={() => setShowColsMenu(false)} />
                  <div className="closet-cols-menu">
                    {[
                      { label: '2 colunas', value: 2 },
                      { label: '3 colunas', value: 3 },
                      { label: '4 colunas', value: 4 },
                      { label: '5 colunas', value: 5 },
                      { label: 'Lista', value: 1 },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        className={`closet-cols-option ${cols === opt.value ? 'active' : ''}`}
                        onClick={() => { setCols(opt.value); localStorage.setItem('mia-closet-cols', String(opt.value)); setShowColsMenu(false) }}
                      >
                        <span>{opt.label}</span>
                        {cols === opt.value && <span>✓</span>}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Filter Drawer Button */}
          <button
            type="button"
            className="filter-drawer-btn"
            onClick={() => setFilterOpen(true)}
            aria-label="Abrir Filtros"
          >
            <SlidersHorizontal size={14} />
            <span>Filtros</span>
            {activeFilterCount > 0 && (
              <span className="filter-badge" id="active-filters-count">{activeFilterCount}</span>
            )}
          </button>
        </div>
      </section>

      {/* ─── 02.1 CLOSET BALANCE STRIP (Saldo sutil de peças e fotos) ─── */}
      {(() => {
        const ghostStatus = evaluateGhostCredits(profile)
        const isPro = userPlan === 'pro'
        return (
          <div className="closet-balance-strip">
            {/* Saldo de Peças */}
            <button
              type="button"
              className={`closet-balance-item ${!isPro && pieces.length >= 20 ? 'limit' : ''}`}
              onClick={() => {
                if (!isPro && pieces.length >= 20) {
                  setShowPieceLimitModal(true)
                }
              }}
              title={!isPro ? `${pieces.length} de 20 peças do Trial cadastradas` : 'Peças ilimitadas (Plano Pro)'}
            >
              <span className="balance-dot piece-dot" />
              <span className="balance-label">Peças:</span>
              <span className="balance-val">
                {pieces.length}{!isPro ? '/20' : ' (Ilimitadas)'}
              </span>
              {!isPro && pieces.length >= 20 && (
                <span className="balance-tag-action">Upgrade</span>
              )}
            </button>

            <span className="closet-balance-divider" />

            {/* Saldo de Fotos de Estúdio (Manequim Fantasma) */}
            <button
              type="button"
              className={`closet-balance-item ${ghostStatus.totalBalance === 0 ? 'empty' : ''}`}
              onClick={() => setShowStudioCreditsModal(true)}
              title="Clique para ver ou comprar fotos de estúdio adicionais"
            >
              <span className="balance-dot studio-dot" />
              <span className="balance-label">Fotos de Estúdio:</span>
              <span className="balance-val">
                {ghostStatus.totalBalance} {ghostStatus.totalBalance === 1 ? 'disponível' : 'disponíveis'}
                {isPro ? ' (mês)' : ' (trial)'}
              </span>
              {ghostStatus.extraCredits > 0 && (
                <span className="balance-extra-tag">+{ghostStatus.extraCredits} extras</span>
              )}
              <span className="balance-tag-action">+ Créditos</span>
            </button>
          </div>
        )
      })()}

      {/* ─── 03. SEARCH & CATEGORY CHIPS FILTER BAR (Fiel ao prototipo.html) ─── */}
      <div className="filter-chips-bar" id="category-filter-bar">
        <div className="search-input-box">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            id="piece-search-input"
            placeholder="Buscar por peça, cor ou marca..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearch('')}
              aria-label="Limpar busca"
            >
              ✕
            </button>
          )}
        </div>

        <div className="category-chips">
          {categoryChips.map(chip => (
            <button
              key={chip.key}
              type="button"
              className={`cat-chip ${activeCategoryChip === chip.key ? 'active' : ''}`}
              onClick={() => setActiveCategoryChip(chip.key)}
            >
              {chip.label} ({chip.count})
            </button>
          ))}
        </div>
      </div>

      {/* ─── BANNER UPGRADE ─── */}
      {showUpgradeBanner && (
        <div className="closet-upgrade-banner">
          <div className="closet-upgrade-banner-info">
            <div className="closet-upgrade-banner-title">🔒 Teste expirado</div>
            <div className="closet-upgrade-banner-sub">Seu período de teste encerrou. Faça upgrade para continuar.</div>
          </div>
          <div className="closet-upgrade-banner-actions">
            <button onClick={() => setShowUpgradeBanner(false)} className="closet-upgrade-banner-close">Fechar</button>
            <a href="/perfil" className="closet-upgrade-btn">⚡ Upgrade Pro</a>
          </div>
        </div>
      )}

      {/* ─── CONTEÚDO: VISÃO ARMÁRIO OU VISÃO GRID ─── */}
      {viewMode === 'interactive' ? (
        loading ? (
          <div className="closet-grid-placeholder">Carregando armário...</div>
        ) : (
          <InteractiveWardrobe
            pieces={filteredPieces}
            anchorPieceId={anchorPieceId}
          />
        )
      ) : (
        /* ─── GRID ORIGINAL ─── */
        <div
          className={cols === 1 ? 'closet-list' : 'closet-grid'}
          style={cols > 1 ? { gridTemplateColumns: `repeat(${cols}, 1fr)` } : undefined}
        >
          {loading ? (
            <div className="closet-grid-placeholder">Carregando...</div>
          ) : filteredPieces.length === 0 ? (
            <div className="closet-grid-placeholder">
              {search || activeCategoryChip !== 'all' || activeGroup !== 'Todos' || activeFilterCount > 0
                ? 'Nenhuma peça encontrada.'
                : 'Seu closet está vazio.\nToque em + para adicionar.'}
            </div>
          ) : (
            filteredPieces.map(piece => (
              <div key={piece.id} className="closet-piece-card" onClick={() => router.push(`/closet/${piece.id}`)}>
                <div className="closet-piece-photo">
                  {piece.photo_url ? (
                    <NextImage src={piece.photo_url} alt={piece.name} fill sizes="(max-width: 768px) 25vw, 20vw" />
                  ) : (
                    <div className="closet-piece-no-photo"><span>👗</span></div>
                  )}
                  {anchorPieceId === piece.id && (
                    <div className="closet-anchor-badge">✦</div>
                  )}
                </div>
                <div className="closet-piece-overlay">
                  <span className="closet-piece-cat">{piece.category}</span>
                  <span className="closet-piece-name">{piece.name}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ─── FAB ─── */}
      <button
        ref={fabRef}
        className="closet-fab"
        onClick={() => {
          if (userPlan === 'expired') { setShowUpgradeBanner(true); return }
          if (userPlan !== 'pro' && pieces.length >= 20) { setShowPieceLimitModal(true); return }
          router.push('/closet/nova-peca')
        }}
      >
        +
      </button>
      </div>

      {/* ─── MODAL ADICIONAR (fluxo wishlist "Já comprei") ─── */}
      <div
        className={`modal-overlay ${modalOpen ? 'open' : ''}`}
        onClick={(e) => { if (e.target === e.currentTarget) resetModal() }}
      >
        <div className="modal-sheet">
          <div className="modal-handle" />
          <div className="modal-title">Nova Peça</div>
          <div className="modal-field">
            <span className="modal-label">Foto</span>
            <label className="upload-label">
              {photoPreview
                ? (
                  <div style={{ position: 'relative', width: '100%', height: '90px', borderRadius: '8px', overflow: 'hidden' }}>
                    <NextImage
                      src={photoPreview}
                      alt="preview"
                      fill
                      unoptimized={photoPreview.startsWith('data:') || photoPreview.startsWith('blob:')}
                      sizes="320px"
                      style={{ objectFit: 'cover' }}
                    />
                  </div>
                )
                : <div className="upload-area">Toque para adicionar foto</div>}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChange} />
            </label>
          </div>
          {photoPreview && (
            <button className="analyze-btn" onClick={handleAnalyze} disabled={analyzing}>
              {analyzing ? <><span className="analyze-spinner" />Analisando...</> : '✦ Analisar com Mia'}
            </button>
          )}
          {aiSuggestion && (
            <div className="mia-badge">
              <span className="mia-badge-icon">✦</span>
              <span className="mia-badge-text">Mia analisou sua peça. Revise e ajuste se quiser.</span>
            </div>
          )}
          <div className="modal-field">
            <span className="modal-label">Nome</span>
            <input className="modal-input" placeholder="Ex: Campus Cinza" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="modal-field">
            <span className="modal-label">Categoria</span>
            <select className="modal-select" value={category} onChange={e => setCategory(e.target.value)}>
              {ALL_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>
          <div className="modal-field">
            <span className="modal-label">Cor</span>
            <input className="modal-input" placeholder="Ex: Cinza mescla" value={color} onChange={e => setColor(e.target.value)} />
          </div>
          <div className="modal-field">
            <span className="modal-label">Marca</span>
            <input className="modal-input" placeholder="Ex: Adidas" value={brand} onChange={e => setBrand(e.target.value)} />
          </div>
          <div className="modal-field">
            <span className="modal-label">
              Fit{aiSuggestion?.fit && <span className="modal-label-badge">MIA</span>}
            </span>
            <div className="modal-chips-row">
              {FIT_OPTIONS.map(f => (
                <button key={f} className={`modal-chip ${fit === f ? 'active' : ''}`} onClick={() => setFit(fit === f ? '' : f)}>{f}</button>
              ))}
            </div>
          </div>
          <div className="modal-field">
            <span className="modal-label">
              Estilo{aiSuggestion?.style_type && <span className="modal-label-badge">MIA</span>}
            </span>
            <div className="modal-chips-row">
              {STYLE_TYPE_OPTIONS.map(o => (
                <button key={o} className={`modal-chip ${styleType === o ? 'active' : ''}`} onClick={() => setStyleType(styleType === o ? '' : o)}>{o}</button>
              ))}
            </div>
          </div>
          <div className="modal-field">
            <span className="modal-label">
              Estação{aiSuggestion?.season && <span className="modal-label-badge">MIA</span>}
            </span>
            <div className="modal-chips-row">
              {SEASON_OPTIONS.map(s => (
                <button key={s} className={`modal-chip ${season === s ? 'active' : ''}`} onClick={() => setSeason(season === s ? '' : s)}>{s}</button>
              ))}
            </div>
          </div>
          <button className="modal-btn" onClick={handleSave} disabled={saving || !name}>
            {saving ? 'Salvando...' : 'Salvar Peça'}
          </button>
        </div>
      </div>

      <TrialExpiredModal
        isOpen={showTrialExpired}
        onClose={() => setShowTrialExpired(false)}
      />

      <WishlistSuggestionsModal
        open={wishlistModalOpen}
        suggestions={wishlistSuggestions}
        savedIds={savedSuggestionIds}
        onSave={handleSaveToWishlist}
        onClose={() => { setWishlistModalOpen(false); setSavedSuggestionIds([]) }}
      />

      <WishlistSavedModal
        open={wishlistSavedOpen}
        items={wishlistItems}
        loading={wishlistLoading}
        onClose={() => setWishlistSavedOpen(false)}
        onPurchased={handleWishlistPurchased}
        onRemove={handleRemoveWishlistItem}
      />

      <ClosetOnboarding
        open={onboardingOpen}
        showNameField={showNameField}
        onComplete={() => {
          setOnboardingOpen(false)
          loadData()
        }}
      />

      <ClosetTour
        open={tourOpen}
        step={tourStep}
        spotlightStyle={spotlightStyle}
        tooltipStyle={tooltipStyle}
        onNext={handleTourNext}
        onFinish={handleTourFinish}
      />

      <ClosetFiltersDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onReset={handleFiltersReset}
        pieces={pieces}
        filteredCount={filteredPieces.length}
        filterCategory={filterCategory}
        setFilterCategory={setFilterCategory}
        filterSeason={filterSeason}
        setFilterSeason={setFilterSeason}
        filterStyle={filterStyle}
        setFilterStyle={setFilterStyle}
        filterColor={filterColor}
        setFilterColor={setFilterColor}
        filterBrand={filterBrand}
        setFilterBrand={setFilterBrand}
        filterFit={filterFit}
        setFilterFit={setFilterFit}
      />

      <PieceLimitModal
        isOpen={showPieceLimitModal}
        onClose={() => setShowPieceLimitModal(false)}
        currentCount={pieces.length}
      />

      <StudioCreditsModal
        isOpen={showStudioCreditsModal}
        onClose={() => setShowStudioCreditsModal(false)}
        isPro={userPlan === 'pro'}
      />
    </>
  )
}
