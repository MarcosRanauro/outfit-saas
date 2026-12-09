'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useOutfitHistory } from '@/hooks/useOutfitHistory'
import { parseLocalDateISO } from '@/lib/outfit-history'

type Outfit = {
  id: string
  name: string
  subtitle: string | null
  style_tags: string[]
  period: string
  occasion: string | null
  why: string | null
  pieces: string[]
  created_at: string
}

type Piece = {
  id: string
  name: string
  category: string
  photo_url: string | null
}

function formatPeriod(period: string): string {
  return period === 'noite' ? 'Noite' : 'Dia'
}

function formatDateBR(dateStr: string | null): string {
  if (!dateStr) return 'Data desconhecida'
  const parsed = parseLocalDateISO(dateStr)
  if (!parsed) return dateStr
  const dd = String(parsed.getDate()).padStart(2, '0')
  const mm = String(parsed.getMonth() + 1).padStart(2, '0')
  const yyyy = parsed.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

export default function OutfitDetailPage() {
  const router = useRouter()
  const params = useParams()
  const outfitId = params.id as string
  const supabase = useMemo(() => createClient(), [])

  const [outfit, setOutfit] = useState<Outfit | null>(null)
  const [outfitPieces, setOutfitPieces] = useState<Piece[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [activePieceIndex, setActivePieceIndex] = useState(0)
  const [occasionDraft, setOccasionDraft] = useState<string | null>(null)
  const [useFeedback, setUseFeedback] = useState<string | null>(null)

  const {
    history,
    pendingOutfitId,
    pendingEntryId,
    getOutfitSummary,
    toggleUseToday,
    removeHistoryEntry,
  } = useOutfitHistory(outfitId)

  const fetchOutfitDetail = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { redirectTo: '/login' as const }
    }

    const { data: outfitData, error } = await supabase
      .from('outfits')
      .select('*')
      .eq('id', outfitId)
      .eq('user_id', user.id)
      .single()

    if (error || !outfitData) {
      return { redirectTo: '/lookbook' as const }
    }

    let orderedPieces: Piece[] = []
    if (outfitData.pieces.length > 0) {
      const { data: piecesData } = await supabase
        .from('pieces')
        .select('id, name, category, photo_url')
        .in('id', outfitData.pieces)
        .eq('user_id', user.id)

      if (piecesData) {
        orderedPieces = outfitData.pieces
          .map((id: string) => piecesData.find(p => p.id === id))
          .filter(Boolean) as Piece[]
      }
    }

    return {
      outfit: outfitData as Outfit,
      pieces: orderedPieces,
    }
  }, [supabase, outfitId])

  useEffect(() => {
    let active = true
    fetchOutfitDetail()
      .then((res) => {
        if (!active) return
        if ('redirectTo' in res && res.redirectTo) {
          router.push(res.redirectTo)
          return
        }
        if ('outfit' in res && res.outfit) {
          setOutfit(res.outfit)
          setOutfitPieces(res.pieces)
          setActivePieceIndex(0)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchOutfitDetail, router])

  async function handleDelete() {
    if (!outfit || !window.confirm('Excluir este outfit do lookbook?')) return
    setDeleting(true)

    try {
      const { error } = await supabase
        .from('outfits')
        .delete()
        .eq('id', outfit.id)

      if (error) throw error
      router.push('/lookbook')
    } catch (err) {
      console.error('Erro ao deletar outfit:', err)
      alert('Erro ao excluir outfit. Tente novamente.')
      setDeleting(false)
    }
  }

  function handleThumbClick(index: number) {
    setActivePieceIndex(index)
  }

  function handleGenerateSimilar() {
    if (!outfit) return
    const occasionPart = outfit.occasion ? ` para ${outfit.occasion}` : ''
    const periodPart = outfit.period ? ` (${formatPeriod(outfit.period)})` : ''
    const msg = `Me gera outfits com vibe similar a "${outfit.name}"${occasionPart}${periodPart}`
    sessionStorage.setItem('mia_auto_message', msg)
    router.push('/mia')
  }

  async function handleToggleUseToday() {
    if (!outfit) return
    const effectiveOccasion = occasionDraft ?? outfit.occasion ?? ''
    const action = await toggleUseToday(outfit, effectiveOccasion)
    if (action === 'added') {
      setUseFeedback('Look registrado no diário de hoje!')
    } else if (action === 'removed') {
      setUseFeedback('Registro de hoje removido do histórico.')
    } else {
      setUseFeedback('Não foi possível atualizar o histórico.')
    }
  }

  async function handleRemoveEntry(entryId: string) {
    const removed = await removeHistoryEntry(entryId)
    if (removed) {
      setUseFeedback('Entrada removida do histórico.')
    }
  }

  if (loading) {
    return <div className="outfit-detail-loading">Carregando...</div>
  }

  if (!outfit) return null

  const mainPhotoUrl =
    outfitPieces[activePieceIndex]?.photo_url ?? outfitPieces[0]?.photo_url ?? null
  const usageSummary = getOutfitSummary(outfit.id)
  const isUsedToday = Boolean(usageSummary.wornTodayEntry)
  const isUsePending = pendingOutfitId === outfit.id
  const effectiveOccasion = occasionDraft ?? outfit.occasion ?? ''

  return (
    <div className="outfit-detail">
      <div className="outfit-detail-photo">
        <div className="outfit-detail-photo-main">
          {mainPhotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mainPhotoUrl} alt={outfit.name} />
          ) : null}
        </div>

        {outfitPieces.length > 0 && (
          <div className="outfit-detail-thumbs">
            {outfitPieces.map((piece, i) => (
              <div
                key={piece.id}
                className={`outfit-detail-thumb ${i === activePieceIndex ? 'active' : ''}`}
                onClick={() => handleThumbClick(i)}
              >
                {piece.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={piece.photo_url} alt={piece.name} />
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="outfit-detail-info">
        <div className="outfit-detail-nav">
          <Link href="/lookbook" className="outfit-detail-back">
            ← Voltar
          </Link>
        </div>

        <div className="outfit-detail-meta-row">
          <p className="outfit-detail-meta">
            {outfit.occasion || 'Sem ocasião'} · {formatPeriod(outfit.period)}
          </p>
          {usageSummary.recentBadge && (
            <span className={`outfit-recent-badge ${isUsedToday ? 'is-today' : ''}`}>
              {usageSummary.recentBadge}
            </span>
          )}
        </div>

        <h1 className="outfit-detail-name">{outfit.name}</h1>

        {outfit.subtitle && (
          <p className="outfit-detail-why">{outfit.subtitle}</p>
        )}

        <div className="outfit-detail-use-box">
          <div className="outfit-detail-use-row">
            <input
              type="text"
              className="outfit-detail-occasion-input"
              value={effectiveOccasion}
              onChange={(e) => setOccasionDraft(e.target.value)}
              placeholder="Ocasião de hoje (ex.: Trabalho)"
              maxLength={40}
              disabled={isUsedToday}
              aria-label="Ocasião do uso de hoje"
            />
            <button
              type="button"
              className={`outfit-detail-use-btn ${isUsedToday ? 'is-used' : ''}`}
              disabled={isUsePending}
              onClick={() => void handleToggleUseToday()}
            >
              {isUsePending
                ? 'Salvando...'
                : isUsedToday
                  ? '✓ Usado hoje'
                  : 'Usar este look hoje'}
            </button>
          </div>

          {useFeedback && (
            <p className="outfit-detail-use-feedback">{useFeedback}</p>
          )}

          {history.length > 0 && (
            <div className="outfit-detail-history-list">
              {history.slice(0, 5).map((entry) => (
                <span key={entry.id} className="outfit-detail-history-chip">
                  <span>
                    {formatDateBR(entry.worn_at)}
                    {entry.occasion ? ` · ${entry.occasion}` : ''}
                  </span>
                  <button
                    type="button"
                    className="outfit-detail-history-remove"
                    disabled={pendingEntryId === entry.id}
                    onClick={() => void handleRemoveEntry(entry.id)}
                    aria-label={`Remover registro de ${formatDateBR(entry.worn_at)}`}
                    title="Remover registro"
                  >
                    {pendingEntryId === entry.id ? '…' : '✕'}
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {outfit.why && (
          <>
            <hr className="outfit-detail-divider" />
            <span className="outfit-detail-why-label">Por que funciona</span>
            <p className="outfit-detail-why">{outfit.why}</p>
          </>
        )}

        {outfit.style_tags?.length > 0 && (
          <div className="outfit-detail-tags">
            {outfit.style_tags.map(tag => (
              <span key={tag} className="outfit-detail-tag">{tag}</span>
            ))}
          </div>
        )}

        {outfitPieces.length > 0 && (
          <>
            <span className="outfit-pieces-label">Peças do outfit</span>
            <div className="outfit-pieces-list">
              {outfitPieces.map(piece => (
                <Link
                  key={piece.id}
                  href={`/closet/${piece.id}`}
                  className="outfit-piece-item"
                >
                  <div className="outfit-piece-thumb">
                    {piece.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={piece.photo_url} alt={piece.name} />
                    ) : null}
                  </div>
                  <div>
                    <div className="outfit-piece-name">{piece.name}</div>
                    <div className="outfit-piece-category">{piece.category}</div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}

        <div className="outfit-detail-actions">
          <button
            className="outfit-detail-delete"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? 'Excluindo...' : 'Excluir'}
          </button>
          <button
            className="outfit-detail-similar"
            onClick={handleGenerateSimilar}
          >
            Gerar outfit similar
          </button>
        </div>
      </div>
    </div>
  )
}
