'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { OutfitHistory, OutfitHistoryInsert } from '@/types/app'
import {
  buildOutfitUsageMap,
  formatLocalDateISO,
  type OutfitUsageSummary,
} from '@/lib/outfit-history'

const EMPTY_SUMMARY: OutfitUsageSummary = {
  wornTodayEntry: null,
  latestWornAt: null,
  recentBadge: null,
  totalCount: 0,
}

export interface LogOutfitWearInput {
  outfitId: string
  wornAt?: string
  occasion?: string | null
}

export function useOutfitHistory(filterOutfitId?: string) {
  const supabase = useMemo(() => createClient(), [])

  const [history, setHistory] = useState<OutfitHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pendingOutfitId, setPendingOutfitId] = useState<string | null>(null)
  const [pendingEntryId, setPendingEntryId] = useState<string | null>(null)

  const fetchHistory = useCallback(async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()
    if (userError) throw userError
    if (!user) return [] as OutfitHistory[]

    let query = supabase
      .from('outfit_history')
      .select('id, user_id, outfit_id, worn_at, occasion, created_at')
      .eq('user_id', user.id)
      .order('worn_at', { ascending: false })
      .order('created_at', { ascending: false })

    if (filterOutfitId) {
      query = query.eq('outfit_id', filterOutfitId)
    }

    const { data, error: queryError } = await query
    if (queryError) throw queryError

    return data ?? []
  }, [supabase, filterOutfitId])

  const reloadHistory = useCallback(async () => {
    setError(null)
    try {
      const data = await fetchHistory()
      setHistory(data)
    } catch (err) {
      console.error('[outfit-history] Erro ao carregar histórico:', err)
      setError('Não foi possível carregar o histórico de looks.')
    } finally {
      setLoading(false)
    }
  }, [fetchHistory])

  useEffect(() => {
    let active = true
    fetchHistory()
      .then((data) => {
        if (!active) return
        setHistory(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        console.error('[outfit-history] Erro ao carregar histórico:', err)
        setError('Não foi possível carregar o histórico de looks.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchHistory])

  const usageByOutfit = useMemo(() => buildOutfitUsageMap(history), [history])

  const getOutfitSummary = useCallback(
    (outfitId: string): OutfitUsageSummary => usageByOutfit[outfitId] ?? EMPTY_SUMMARY,
    [usageByOutfit]
  )

  const logOutfitWear = useCallback(
    async ({ outfitId, wornAt, occasion }: LogOutfitWearInput): Promise<OutfitHistory | null> => {
      setPendingOutfitId(outfitId)
      setError(null)
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()
        if (userError) throw userError
        if (!user) return null

        const payload: OutfitHistoryInsert = {
          user_id: user.id,
          outfit_id: outfitId,
          worn_at: wornAt ?? formatLocalDateISO(new Date()),
          occasion: occasion?.trim() ? occasion.trim() : null,
        }

        const { data, error: insertError } = await supabase
          .from('outfit_history')
          .insert(payload)
          .select('id, user_id, outfit_id, worn_at, occasion, created_at')
          .single()

        if (insertError) throw insertError
        if (data) {
          setHistory((prev) => [data, ...prev])
        }
        return data ?? null
      } catch (err) {
        console.error('[outfit-history] Erro ao registrar uso do look:', err)
        setError('Não foi possível registrar o uso do look.')
        return null
      } finally {
        setPendingOutfitId(null)
      }
    },
    [supabase]
  )

  const removeHistoryEntry = useCallback(
    async (entryId: string): Promise<boolean> => {
      setPendingEntryId(entryId)
      setError(null)
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()
        if (userError) throw userError
        if (!user) return false

        const { error: deleteError } = await supabase
          .from('outfit_history')
          .delete()
          .eq('id', entryId)
          .eq('user_id', user.id)

        if (deleteError) throw deleteError
        setHistory((prev) => prev.filter((item) => item.id !== entryId))
        return true
      } catch (err) {
        console.error('[outfit-history] Erro ao remover entrada do histórico:', err)
        setError('Não foi possível remover o registro do histórico.')
        return false
      } finally {
        setPendingEntryId(null)
      }
    },
    [supabase]
  )

  const toggleUseToday = useCallback(
    async (
      outfit: { id: string; occasion?: string | null },
      customOccasion?: string | null
    ): Promise<'added' | 'removed' | null> => {
      const summary = usageByOutfit[outfit.id]
      if (summary?.wornTodayEntry) {
        setPendingOutfitId(outfit.id)
        const removed = await removeHistoryEntry(summary.wornTodayEntry.id)
        setPendingOutfitId(null)
        return removed ? 'removed' : null
      }

      const chosenOccasion =
        customOccasion !== undefined ? customOccasion : (outfit.occasion ?? null)
      const inserted = await logOutfitWear({
        outfitId: outfit.id,
        wornAt: formatLocalDateISO(new Date()),
        occasion: chosenOccasion,
      })
      return inserted ? 'added' : null
    },
    [usageByOutfit, removeHistoryEntry, logOutfitWear]
  )

  return {
    history,
    loading,
    error,
    pendingOutfitId,
    pendingEntryId,
    usageByOutfit,
    getOutfitSummary,
    logOutfitWear,
    removeHistoryEntry,
    toggleUseToday,
    reloadHistory,
  }
}
