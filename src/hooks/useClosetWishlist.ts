'use client'

import { useCallback, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Piece, WishlistItem } from '@/types/app'
import type { WishlistSuggestion } from '@/components/closet/WishlistSuggestionsModal'
import { toBase64, compressPiecePhoto, moderateImage, uploadImage, MODERATION_CONTENT_MESSAGE } from '@/lib/image'
import type { UserPlanStatus } from '@/hooks/useClosetData'

export interface AiSuggestion {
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

interface UseClosetWishlistParams {
  supabase: SupabaseClient
  userPlan: UserPlanStatus
  piecesCount: number
  onPieceAdded: (piece: Piece) => void
  onTrialExpired: () => void
  onUpgradeRequired: () => void
  onPieceLimitReached: () => void
}

export function useClosetWishlist({
  supabase,
  userPlan,
  piecesCount,
  onPieceAdded,
  onTrialExpired,
  onUpgradeRequired,
  onPieceLimitReached,
}: UseClosetWishlistParams) {
  // Wishlist state
  const [wishlistGenerating, setWishlistGenerating] = useState(false)
  const [wishlistSuggestions, setWishlistSuggestions] = useState<WishlistSuggestion[]>([])
  const [wishlistModalOpen, setWishlistModalOpen] = useState(false)
  const [savedSuggestionIds, setSavedSuggestionIds] = useState<number[]>([])
  const [wishlistSavedOpen, setWishlistSavedOpen] = useState(false)
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([])
  const [wishlistLoading, setWishlistLoading] = useState(false)
  const [purchasingWishlistId, setPurchasingWishlistId] = useState<string | null>(null)

  // Quick-add modal state (fluxo wishlist "Já comprei")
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

  const resetModal = useCallback(() => {
    setName('')
    setCategory('Camiseta / Blusa')
    setColor('')
    setBrand('')
    setPhoto(null)
    setPhotoPreview(null)
    setFit('')
    setStyleType('')
    setSeason('')
    setAiSuggestion(null)
    setPurchasingWishlistId(null)
    setModalOpen(false)
  }, [])

  const handlePhotoChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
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
  }, [])

  const handleAnalyze = useCallback(async () => {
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
      if (!res.ok) {
        alert(data.error || 'Erro ao analisar a foto. Tente novamente.')
        return
      }
      if (data.suggestion) {
        const s = data.suggestion as AiSuggestion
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
  }, [photo])

  const handleSave = useCallback(async () => {
    if (!name || !category) return
    setSaving(true)
    if (userPlan === 'expired') {
      onUpgradeRequired()
      setSaving(false)
      resetModal()
      return
    }
    if (userPlan !== 'pro' && piecesCount >= 20) {
      onPieceLimitReached()
      setSaving(false)
      resetModal()
      return
    }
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
      const { data, error } = await supabase
        .from('pieces')
        .insert({
          user_id: user.id,
          code: `P${Date.now()}`,
          name,
          category,
          color: color || null,
          brand: brand || null,
          photo_url,
          fit: fit || null,
          style_type: styleType || null,
          season: season || null,
        })
        .select()
        .single()
      if (error) throw error
      if (data) onPieceAdded(data)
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
  }, [
    name,
    category,
    userPlan,
    piecesCount,
    supabase,
    photo,
    color,
    brand,
    fit,
    styleType,
    season,
    onPieceAdded,
    purchasingWishlistId,
    resetModal,
    onUpgradeRequired,
    onPieceLimitReached,
  ])

  const handleGenerateWishlist = useCallback(async () => {
    setWishlistGenerating(true)
    try {
      const res = await fetch('/api/wishlist/generate', { method: 'POST' })
      const data = await res.json()
      if (data.code === 'TRIAL_EXPIRED') {
        onTrialExpired()
        return
      }
      if (data.suggestions) {
        setWishlistSuggestions(data.suggestions)
        setSavedSuggestionIds([])
        setWishlistModalOpen(true)
      }
    } catch {}
    finally {
      setWishlistGenerating(false)
    }
  }, [onTrialExpired])

  const loadWishlistItems = useCallback(async () => {
    setWishlistLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setWishlistLoading(false)
      return
    }
    const { data } = await supabase
      .from('wishlist_items')
      .select('*')
      .eq('user_id', user.id)
      .eq('purchased', false)
      .order('created_at', { ascending: false })
    setWishlistItems(data || [])
    setWishlistLoading(false)
  }, [supabase])

  const handleSaveToWishlist = useCallback(async (suggestion: WishlistSuggestion, index: number) => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      await supabase.from('wishlist_items').insert({
        user_id: user.id,
        category: suggestion.category,
        name: suggestion.name,
        color: suggestion.color || null,
        reason: suggestion.reason,
        priority: suggestion.priority,
      })
      setSavedSuggestionIds(prev => [...prev, index])
    } catch (err) {
      console.error('Erro ao salvar na wishlist:', err)
      alert('Erro ao salvar. Tente novamente.')
    }
  }, [supabase])

  const handleRemoveWishlistItem = useCallback(async (id: string) => {
    try {
      await supabase.from('wishlist_items').delete().eq('id', id)
      setWishlistItems(prev => prev.filter(i => i.id !== id))
    } catch (err) {
      console.error('Erro ao remover da wishlist:', err)
    }
  }, [supabase])

  const handleWishlistPurchased = useCallback((item: WishlistItem) => {
    setName(item.name)
    setCategory(item.category)
    setColor(item.color || '')
    setBrand('')
    setPhoto(null)
    setPhotoPreview(null)
    setPurchasingWishlistId(item.id)
    setWishlistSavedOpen(false)
    setModalOpen(true)
  }, [])

  const closeWishlistSuggestions = useCallback(() => {
    setWishlistModalOpen(false)
    setSavedSuggestionIds([])
  }, [])

  const openWishlistSaved = useCallback(() => {
    void loadWishlistItems()
    setWishlistSavedOpen(true)
  }, [loadWishlistItems])

  return {
    wishlistGenerating,
    wishlistSuggestions,
    wishlistModalOpen,
    savedSuggestionIds,
    wishlistSavedOpen,
    wishlistItems,
    wishlistLoading,
    handleGenerateWishlist,
    openWishlistSaved,
    closeWishlistSuggestions,
    setWishlistSavedOpen,
    handleSaveToWishlist,
    handleRemoveWishlistItem,
    handleWishlistPurchased,
    quickAdd: {
      modalOpen,
      saving,
      name,
      setName,
      category,
      setCategory,
      color,
      setColor,
      brand,
      setBrand,
      photoPreview,
      analyzing,
      aiSuggestion,
      fit,
      setFit,
      styleType,
      setStyleType,
      season,
      setSeason,
      handlePhotoChange,
      handleAnalyze,
      handleSave,
      resetModal,
    },
  }
}
