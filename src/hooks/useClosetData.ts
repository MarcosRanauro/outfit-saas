'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  ensureAnchorPieceInStorage,
  readAnchorPieces,
  removeAnchorPieceFromStorage,
  toAnchorPiece,
  toggleAnchorPieceInStorage,
  type AnchorPiece,
  type AnchorToggleResult,
} from '@/lib/anchor-pieces'
import type { Piece } from '@/types/app'

export type ClosetProfile = {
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

export type UserPlanStatus = 'pro' | 'trial' | 'expired' | 'free'

export function isProfileBodyIncomplete(profile: ClosetProfile): boolean {
  const heightMissing = profile.height == null || String(profile.height).trim() === ''
  const weightMissing = profile.weight == null || String(profile.weight).trim() === ''
  return heightMissing || weightMissing
}

function computeEffectivePlan(profile: ClosetProfile): UserPlanStatus {
  const dbPlan = profile.plan || 'free'
  const trialEndsAt = profile.trial_ends_at ? new Date(profile.trial_ends_at) : null
  const isTrialActive = trialEndsAt !== null && trialEndsAt > new Date()
  if (dbPlan === 'pro') return 'pro'
  return isTrialActive ? 'trial' : 'expired'
}

export function useClosetData() {
  const supabase = useMemo(() => createClient(), [])

  const [pieces, setPieces] = useState<Piece[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<ClosetProfile | null>(null)
  const [userPlan, setUserPlan] = useState<UserPlanStatus>('free')
  const [anchorPieces, setAnchorPieces] = useState<AnchorPiece[]>(() => readAnchorPieces())

  const anchorPieceIds = useMemo(
    () => anchorPieces.map((piece) => piece.id),
    [anchorPieces]
  )

  const fetchClosetData = useCallback(async () => {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError) throw userError
    if (!user) return null

    const [piecesResult, profileResult] = await Promise.all([
      supabase
        .from('pieces')
        .select(`
          *,
          piece_photos (
            id,
            url,
            is_cover,
            is_studio,
            sort_order
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('plan, name, height, weight, style, closet_tour_completed, trial_ends_at, usage_studio_generations, usage_reset_at, extra_ghost_credits')
        .eq('id', user.id)
        .single(),
    ])

    if (piecesResult.error) throw piecesResult.error

    return {
      pieces: piecesResult.data ?? [],
      profile: profileResult.data ?? null,
    }
  }, [supabase])

  const loadData = useCallback(async () => {
    setError(null)
    try {
      const result = await fetchClosetData()
      if (result) {
        setPieces(result.pieces)
        if (result.profile) {
          setProfile(result.profile)
          setUserPlan(computeEffectivePlan(result.profile))
        } else {
          setProfile(null)
        }
      }
    } catch (err) {
      console.error('[closet] Erro ao carregar dados:', err)
      setError('Não foi possível carregar seu closet.')
    } finally {
      setLoading(false)
    }
  }, [fetchClosetData])

  useEffect(() => {
    let active = true
    fetchClosetData()
      .then((result) => {
        if (!active || !result) return
        setPieces(result.pieces)
        if (result.profile) {
          setProfile(result.profile)
          setUserPlan(computeEffectivePlan(result.profile))
        } else {
          setProfile(null)
        }
      })
      .catch((err) => {
        if (!active) return
        console.error('[closet] Erro ao carregar dados:', err)
        setError('Não foi possível carregar seu closet.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchClosetData])

  const addPiece = useCallback((piece: Piece) => {
    setPieces(prev => [piece, ...prev])
  }, [])

  const updatePiece = useCallback((updated: Piece) => {
    setPieces(prev => prev.map(p => (p.id === updated.id ? updated : p)))
  }, [])

  const deletePiece = useCallback(async (id: string): Promise<boolean> => {
    try {
      const { error: deleteError } = await supabase.from('pieces').delete().eq('id', id)
      if (deleteError) throw deleteError
      setPieces(prev => prev.filter(p => p.id !== id))
      setAnchorPieces(removeAnchorPieceFromStorage(id))
      return true
    } catch (err) {
      console.error('[closet] Erro ao excluir peça:', err)
      return false
    }
  }, [supabase])

  const toggleAnchorPiece = useCallback((piece: Piece): AnchorToggleResult => {
    const result = toggleAnchorPieceInStorage(toAnchorPiece(piece))
    if (result.action !== 'limit_reached') {
      setAnchorPieces(result.pieces)
    }
    return result
  }, [])

  const ensureAnchorPiece = useCallback((piece: Piece): AnchorPiece[] => {
    const next = ensureAnchorPieceInStorage(toAnchorPiece(piece))
    setAnchorPieces(next)
    return next
  }, [])

  const completeTour = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('profiles').update({ closet_tour_completed: true }).eq('id', user.id)
    }
    setProfile(prev => (prev ? { ...prev, closet_tour_completed: true } : prev))
  }, [supabase])

  return {
    supabase,
    pieces,
    loading,
    error,
    profile,
    userPlan,
    anchorPieces,
    anchorPieceIds,
    loadData,
    addPiece,
    updatePiece,
    deletePiece,
    toggleAnchorPiece,
    ensureAnchorPiece,
    completeTour,
  }
}
