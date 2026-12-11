'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  PRO_LIMITS,
  TRIAL_LIMITS,
  getStudioLimit,
  getUsagePercent,
  getUsageClass,
} from '@/config/plan-limits'

export const PROFILE_STYLES = ['Streetwear', 'Sportwear', 'Casual', 'Social', 'Minimalista']

export interface ProfileUpdate {
  name?: string
  height?: number | null
  weight?: number | null
  style?: string | null
  avatar_url?: string
}

export type ProfileData = {
  id: string
  name: string | null
  height: number | null
  weight: number | null
  style: string | null
  avatar_url: string | null
  plan: string
  trial_ends_at: string | null
  usage_mia_generations: number | null
  usage_outfit_generations: number | null
  usage_pieces_analyzed: number | null
  usage_studio_generations: number | null
  extra_ghost_credits?: number | null
}

export type LastPiece = {
  id: string
  name: string
  photo_url: string | null
}

export type LastOutfit = {
  id: string
  name: string
  photo_url: string | null
}

function getTrialDaysLeft(trialEndsAt: string | null): number {
  if (!trialEndsAt) return 0
  const diff = new Date(trialEndsAt).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

function parseStyles(style: string | null): { selected: string[]; custom: string } {
  const current = style?.split('/').map(s => s.trim()) || []
  return {
    selected: current.filter(s => PROFILE_STYLES.includes(s)),
    custom: current.filter(s => !PROFILE_STYLES.includes(s)).join(''),
  }
}

export function useProfileData() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()

  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [email, setEmail] = useState('')
  const [piecesCount, setPiecesCount] = useState(0)
  const [outfitsCount, setOutfitsCount] = useState(0)
  const [lastPiece, setLastPiece] = useState<LastPiece | null>(null)
  const [lastOutfit, setLastOutfit] = useState<LastOutfit | null>(null)
  const [loading, setLoading] = useState(true)

  const [editing, setEditing] = useState(false)
  const [inlineField, setInlineField] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [editStyles, setEditStyles] = useState<string[]>([])
  const [editCustomStyle, setEditCustomStyle] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)

  const [cropOpen, setCropOpen] = useState(false)
  const [studioCreditsOpen, setStudioCreditsOpen] = useState(false)
  const [upgradeLoading, setUpgradeLoading] = useState(false)
  const [manageLoading, setManageLoading] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [avatarVersion] = useState(() => Date.now())

  const inlineInputRef = useRef<HTMLInputElement>(null)
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const syncFormFromProfile = useCallback((p: ProfileData) => {
    setName(p.name || '')
    setHeight(p.height?.toString() || '')
    setWeight(p.weight?.toString() || '')
    const { selected, custom } = parseStyles(p.style)
    setEditStyles(selected)
    setEditCustomStyle(custom)
  }, [])

  const fetchAllProfileData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const [
      { data: profileData },
      { count: pieces },
      { count: outfits },
      { data: lastPieceData },
      { data: lastOutfitData },
    ] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('pieces').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('outfits').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase
        .from('pieces')
        .select('id, name, photo_url')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('outfits')
        .select('id, name, pieces')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ])

    let lastOutfitPhoto: string | null = null
    if (lastOutfitData?.pieces?.[0]) {
      const { data: coverPiece } = await supabase
        .from('pieces')
        .select('photo_url')
        .eq('id', lastOutfitData.pieces[0])
        .eq('user_id', user.id)
        .maybeSingle()
      lastOutfitPhoto = coverPiece?.photo_url ?? null
    }

    return {
      email: user.email || '',
      profileData: (profileData as ProfileData | null) ?? null,
      piecesCount: pieces || 0,
      outfitsCount: outfits || 0,
      lastPiece: lastPieceData ?? null,
      lastOutfit: lastOutfitData
        ? { id: lastOutfitData.id, name: lastOutfitData.name, photo_url: lastOutfitPhoto }
        : null,
    }
  }, [supabase])

  const applyFetchedData = useCallback((result: NonNullable<Awaited<ReturnType<typeof fetchAllProfileData>>>) => {
    setEmail(result.email)
    if (result.profileData) {
      setProfile(result.profileData)
      syncFormFromProfile(result.profileData)
    }
    setPiecesCount(result.piecesCount)
    setOutfitsCount(result.outfitsCount)
    setLastPiece(result.lastPiece)
    setLastOutfit(result.lastOutfit)
  }, [syncFormFromProfile])

  useEffect(() => {
    let active = true

    const params = new URLSearchParams(window.location.search)
    const upgradeParam = params.get('upgrade')
    if (upgradeParam === 'success') {
      alert('🎉 Bem-vindo ao Mia Pro! Seu plano foi ativado.')
      window.history.replaceState({}, '', '/perfil')
    } else if (upgradeParam === 'cancelled') {
      window.history.replaceState({}, '', '/perfil')
    }

    fetchAllProfileData()
      .then((result) => {
        if (!active || !result) return
        applyFetchedData(result)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchAllProfileData, applyFetchedData])

  useEffect(() => {
    if (inlineField && inlineInputRef.current) {
      inlineInputRef.current.focus()
    }
  }, [inlineField])

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current)
      }
    }
  }, [])

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }, [supabase, router])

  const handleDeleteAccount = useCallback(async () => {
    setDeleteLoading(true)
    setDeleteError('')
    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: deleteConfirm }),
      })
      if (!res.ok) throw new Error('delete_failed')
      await supabase.auth.signOut()
      router.push('/login')
    } catch {
      setDeleteError('Não foi possível apagar a conta. Tente novamente ou fale com suporte@miaoutfitai.com.br.')
      setDeleteLoading(false)
    }
  }, [deleteConfirm, supabase, router])

  const closeDeleteModal = useCallback(() => {
    if (deleteLoading) return
    setDeleteOpen(false)
    setDeleteConfirm('')
    setDeleteError('')
  }, [deleteLoading])

  const startEditing = useCallback(() => {
    if (profile) syncFormFromProfile(profile)
    setEditing(true)
    setInlineField(null)
  }, [profile, syncFormFromProfile])

  const cancelEditing = useCallback(() => {
    if (profile) syncFormFromProfile(profile)
    setEditing(false)
    setInlineField(null)
  }, [profile, syncFormFromProfile])

  const buildStyleValue = useCallback((): string | null => {
    const all = [...editStyles]
    if (editCustomStyle.trim()) all.push(editCustomStyle.trim())
    return all.length > 0 ? all.join(' / ') : null
  }, [editStyles, editCustomStyle])

  const saveProfile = useCallback(async (updateData: ProfileUpdate) => {
    if (!profile) return false
    setSaving(true)

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', profile.id)
        .select()
        .single()

      if (error) throw error
      if (data) {
        const updated = data as ProfileData
        setProfile(updated)
        syncFormFromProfile(updated)
        setSavedNotice(true)
        if (savedTimerRef.current) {
          clearTimeout(savedTimerRef.current)
        }
        savedTimerRef.current = setTimeout(() => {
          setSavedNotice(false)
        }, 2600)
      }
      return true
    } catch (err) {
      console.error('Erro ao salvar perfil:', err)
      alert('Erro ao salvar. Tente novamente.')
      return false
    } finally {
      setSaving(false)
    }
  }, [profile, supabase, syncFormFromProfile])

  const handleSaveAll = useCallback(async () => {
    const ok = await saveProfile({
      name: name || undefined,
      height: parseInt(height) || null,
      weight: parseFloat(weight) || null,
      style: buildStyleValue(),
    })
    if (ok) {
      setEditing(false)
      setInlineField(null)
    }
  }, [saveProfile, name, height, weight, buildStyleValue])

  const saveInlineField = useCallback(async (field: string) => {
    if (!profile) return

    const updateData: ProfileUpdate = {}
    if (field === 'name') updateData.name = name || undefined
    if (field === 'height') updateData.height = parseInt(height) || null
    if (field === 'weight') updateData.weight = parseFloat(weight) || null
    if (field === 'style') updateData.style = buildStyleValue()

    const ok = await saveProfile(updateData)
    if (ok) setInlineField(null)
  }, [profile, name, height, weight, buildStyleValue, saveProfile])

  const openInlineField = useCallback((field: string) => {
    if (editing || !profile) return
    syncFormFromProfile(profile)
    setInlineField(field)
  }, [editing, profile, syncFormFromProfile])

  const toggleEditStyle = useCallback((style: string) => {
    setEditStyles(prev =>
      prev.includes(style) ? prev.filter(x => x !== style) : [...prev, style]
    )
  }, [])

  const handleUpgrade = useCallback(async () => {
    setUpgradeLoading(true)
    try {
      const res = await fetch('/api/stripe/checkout', { method: 'POST' })
      const data = await res.json()

      if (res.ok && data.url) {
        window.location.href = data.url
        return
      }

      alert(
        data.details || data.error || 'Não foi possível iniciar o pagamento agora. Tente novamente em instantes.'
      )
    } catch {
      alert('Não foi possível iniciar o pagamento agora. Tente novamente em instantes.')
    } finally {
      setUpgradeLoading(false)
    }
  }, [])

  const handleManageSubscription = useCallback(async () => {
    setManageLoading(true)
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' })
      const data = await res.json()

      if (res.ok && data.url) {
        window.location.href = data.url
        return
      }

      if (res.status === 400) {
        alert(
          'Não encontramos uma assinatura ativa vinculada à sua conta. Se você acabou de assinar, aguarde alguns minutos.'
        )
        return
      }

      alert('Não foi possível abrir o gerenciamento de assinatura agora. Tente novamente em instantes.')
    } catch {
      alert('Não foi possível abrir o gerenciamento de assinatura agora. Tente novamente em instantes.')
    } finally {
      setManageLoading(false)
    }
  }, [])

  const handleAvatarSave = useCallback(async (url: string) => {
    if (!profile) return

    try {
      await supabase
        .from('profiles')
        .update({ avatar_url: url })
        .eq('id', profile.id)

      setCropOpen(false)
      window.location.reload()
    } catch (err) {
      console.error('Erro ao salvar avatar:', err)
      alert('Erro ao salvar foto. Tente novamente.')
    }
  }, [profile, supabase])

  const stylesCount = profile?.style
    ? profile.style.split('/').filter(Boolean).length
    : 0

  const trialDaysLeft = getTrialDaysLeft(profile?.trial_ends_at ?? null)
  const isPro = profile?.plan === 'pro'
  const isUnlimited = isPro || trialDaysLeft > 0
  const planKey: 'pro' | 'free' = isPro ? 'pro' : 'free'

  const piecesUnlimited = isPro && PRO_LIMITS.max_pieces === 'unlimited'
  const piecesLimit = typeof PRO_LIMITS.max_pieces === 'number' && isPro
    ? PRO_LIMITS.max_pieces
    : TRIAL_LIMITS.max_pieces
  const piecesPct = piecesUnlimited
    ? getUsagePercent(piecesCount, 999)
    : getUsagePercent(piecesCount, piecesLimit)
  const piecesFillClass = piecesUnlimited ? '' : getUsageClass(piecesCount, piecesLimit)
  const studioLimit = getStudioLimit(isPro, trialDaysLeft)
  const extraCredits = Math.max(0, profile?.extra_ghost_credits ?? 0)
  const isLowExtraCredits = extraCredits <= 3
  const avatarInitial = (profile?.name || email || 'U').charAt(0).toUpperCase()

  return {
    loading,
    profile,
    email,
    piecesCount,
    outfitsCount,
    lastPiece,
    lastOutfit,
    avatarVersion,
    avatarInitial,
    stylesCount,
    trialDaysLeft,
    isPro,
    isUnlimited,
    planKey,
    piecesUnlimited,
    piecesLimit,
    piecesPct,
    piecesFillClass,
    studioLimit,
    extraCredits,
    isLowExtraCredits,
    editing,
    inlineField,
    inlineInputRef,
    name,
    setName,
    height,
    setHeight,
    weight,
    setWeight,
    editStyles,
    toggleEditStyle,
    editCustomStyle,
    setEditCustomStyle,
    saving,
    savedNotice,
    startEditing,
    cancelEditing,
    handleSaveAll,
    saveInlineField,
    openInlineField,
    cropOpen,
    setCropOpen,
    handleAvatarSave,
    studioCreditsOpen,
    setStudioCreditsOpen,
    upgradeLoading,
    manageLoading,
    handleUpgrade,
    handleManageSubscription,
    deleteOpen,
    setDeleteOpen,
    deleteConfirm,
    setDeleteConfirm,
    deleteLoading,
    deleteError,
    handleDeleteAccount,
    closeDeleteModal,
    handleLogout,
    navigate: router.push,
  }
}
