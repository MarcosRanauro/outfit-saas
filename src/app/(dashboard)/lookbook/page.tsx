'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import LookbookFiltersDrawer, { LookbookFilters } from '@/components/lookbook/LookbookFiltersDrawer'
import OutfitRack from '@/components/lookbook/OutfitRack'
import OutfitWeeklyDiary from '@/components/lookbook/OutfitWeeklyDiary'
import { useOutfitHistory } from '@/hooks/useOutfitHistory'
import {
  getWeekStartMonday,
  groupHistoryByWeek,
  type OutfitUsageSummary,
} from '@/lib/outfit-history'

type LookbookViewMode = 'rack' | 'cards'

const emptySubscribe = () => () => {}

function readStoredViewMode(): LookbookViewMode {
  if (typeof window === 'undefined') return 'rack'
  const saved = localStorage.getItem('mia-lookbook-view-mode')
  return saved === 'rack' || saved === 'cards' ? saved : 'rack'
}

const QUICK_OCCASION_CHIPS = [
  'Dia a Dia', 'Shopping', 'Amigos', 'Viagem', 'Faculdade', 'Trabalho', 'Reunião',
  'Academia', 'Café', 'Praia', 'Lazer', 'Ensaio', 'Evento Cultural', 'Ao Ar Livre',
]

const EMPTY_FILTERS: LookbookFilters = {
  periodo: [],
  ocasiao: [],
  estilo: [],
  estacao: [],
}

type Outfit = {
  id: string
  name: string
  subtitle: string | null
  style_tags: string[]
  occasion_tags?: string[] | null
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
  season: string | null
  photo_url: string | null
  color?: string | null
  brand?: string | null
}

function formatPeriod(period: string): string {
  return period === 'noite' ? 'Noite' : 'Dia'
}

interface OutfitCardProps {
  outfit: Outfit
  outfitPieces: Piece[]
  activePiece: number
  usageSummary?: OutfitUsageSummary
  isUsePending?: boolean
  onActivePieceChange: (index: number) => void
  onToggleUseToday: (outfit: Outfit) => void
  onDelete: (id: string) => void
  onNavigate: (id: string) => void
}

function OutfitCard({
  outfit,
  outfitPieces,
  activePiece,
  usageSummary,
  isUsePending = false,
  onActivePieceChange,
  onToggleUseToday,
  onDelete,
  onNavigate,
}: OutfitCardProps) {
  const mainPhotoUrl = outfitPieces[activePiece]?.photo_url ?? outfitPieces[0]?.photo_url ?? null
  const description = outfit.subtitle || outfit.why || ''
  const isUsedToday = Boolean(usageSummary?.wornTodayEntry)

  return (
    <div className="outfit-card" onClick={() => onNavigate(outfit.id)}>
      <div className="outfit-card-body">
        <div className="outfit-card-photo">
          {mainPhotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mainPhotoUrl} alt={outfit.name} />
          ) : (
            <div style={{ width: '100%', height: '100%' }} />
          )}
        </div>

        <div className="outfit-card-info">
          <div className="outfit-card-meta-row">
            <span className="outfit-occasion">
              {outfit.occasion || 'Sem ocasião'} · {formatPeriod(outfit.period)}
            </span>
            {usageSummary?.recentBadge && (
              <span className={`outfit-recent-badge ${isUsedToday ? 'is-today' : ''}`}>
                {usageSummary.recentBadge}
              </span>
            )}
          </div>
          <h3 className="outfit-name">{outfit.name}</h3>
          {description && <p className="outfit-desc">{description}</p>}
          {outfit.style_tags?.length > 0 && (
            <div className="outfit-tags">
              {outfit.style_tags.map(tag => (
                <span key={tag} className="outfit-tag">{tag}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="outfit-card-footer">
        <div className="outfit-thumbs">
          {outfitPieces.map((piece, i) => (
            <div
              key={piece.id}
              className={`outfit-thumb ${i === activePiece ? 'active' : ''}`}
              onClick={(e) => {
                e.stopPropagation()
                onActivePieceChange(i)
              }}
            >
              {piece.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={piece.photo_url} alt={piece.name} />
              ) : null}
            </div>
          ))}
        </div>
        <div className="outfit-card-footer-actions">
          <button
            type="button"
            className={`outfit-use-btn ${isUsedToday ? 'is-used' : ''}`}
            disabled={isUsePending}
            onClick={(e) => {
              e.stopPropagation()
              onToggleUseToday(outfit)
            }}
          >
            {isUsePending ? 'Salvando...' : isUsedToday ? '✓ Usado hoje' : 'Usar hoje'}
          </button>
          <button
            type="button"
            className="outfit-delete"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(outfit.id)
            }}
          >
            Excluir
          </button>
        </div>
      </div>
    </div>
  )
}

export default function LookbookPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  const [viewModeState, setViewModeState] = useState<LookbookViewMode>(readStoredViewMode)
  const viewMode: LookbookViewMode = mounted ? viewModeState : 'rack'

  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [pieces, setPieces] = useState<Record<string, Piece>>({})
  const [loading, setLoading] = useState(true)
  const [activePieces, setActivePieces] = useState<Record<string, number>>({})

  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<LookbookFilters>(EMPTY_FILTERS)
  const [activeChips, setActiveChips] = useState<string[]>([])
  const [filterOpen, setFilterOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const {
    history,
    loading: historyLoading,
    pendingOutfitId,
    pendingEntryId,
    usageByOutfit,
    logOutfitWear,
    removeHistoryEntry,
    toggleUseToday,
  } = useOutfitHistory()

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToastMessage(msg)
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3000)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const fetchLookbookData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const [outfitsRes, piecesRes] = await Promise.all([
      supabase
        .from('outfits')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('pieces')
        .select('id, name, category, season, photo_url, color, brand')
        .eq('user_id', user.id),
    ])

    const piecesMap: Record<string, Piece> = {}
    if (piecesRes.data) {
      piecesRes.data.forEach(p => { piecesMap[p.id] = p })
    }

    return {
      outfits: (outfitsRes.data ?? []) as Outfit[],
      pieces: piecesMap,
    }
  }, [supabase])

  useEffect(() => {
    let active = true
    fetchLookbookData()
      .then((result) => {
        if (!active || !result) return
        setOutfits(result.outfits)
        setPieces(result.pieces)
      })
      .catch((err) => {
        console.error('Erro ao carregar lookbook:', err)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchLookbookData])

  const currentWeekEntriesCount = useMemo(() => {
    const days = groupHistoryByWeek(history, getWeekStartMonday(new Date()))
    return days.reduce((acc, day) => acc + day.entries.length, 0)
  }, [history])

  async function confirmDelete(outfitId: string) {
    if (!window.confirm('Excluir este outfit do lookbook?')) return

    try {
      const { error } = await supabase
        .from('outfits')
        .delete()
        .eq('id', outfitId)

      if (error) throw error
      setOutfits(prev => prev.filter(o => o.id !== outfitId))
    } catch (err) {
      console.error('Erro ao deletar outfit:', err)
      alert('Erro ao excluir outfit. Tente novamente.')
    }
  }

  async function handleCardToggleUseToday(outfit: Outfit) {
    const action = await toggleUseToday(outfit)
    if (action === 'added') {
      showToast(`Look "${outfit.name}" registrado no diário de hoje!`)
    } else if (action === 'removed') {
      showToast(`Registro de hoje de "${outfit.name}" removido.`)
    } else {
      showToast('Não foi possível atualizar o histórico. Tente novamente.')
    }
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS)
    setActiveChips([])
  }

  function toggleChip(occ: string) {
    setActiveChips(prev =>
      prev.includes(occ) ? prev.filter(x => x !== occ) : [...prev, occ]
    )
  }

  function scrollToDiary() {
    const el = document.getElementById('outfit-weekly-diary')
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const activeFilterCount =
    filters.periodo.length +
    filters.ocasiao.length +
    filters.estilo.length +
    filters.estacao.length

  const hasActiveFilters = activeFilterCount > 0 || activeChips.length > 0

  const filtered = outfits.filter(outfit => {
    if (search && !outfit.name.toLowerCase().includes(search.toLowerCase())) {
      return false
    }

    if (filters.periodo.length > 0 && !filters.periodo.includes(outfit.period)) {
      return false
    }

    const activeOcasiao = [...filters.ocasiao, ...activeChips]
    if (activeOcasiao.length > 0) {
      if (!outfit.occasion || !activeOcasiao.some(o => outfit.occasion === o)) {
        return false
      }
    }

    if (filters.estilo.length > 0) {
      const tags = outfit.style_tags ?? []
      const match = filters.estilo.some(e =>
        tags.some(tag => tag.toLowerCase() === e.toLowerCase())
      )
      if (!match) return false
    }

    if (filters.estacao.length > 0) {
      const outfitSeasons = outfit.pieces
        .map(id => pieces[id]?.season)
        .filter((s): s is string => Boolean(s))
      const match = filters.estacao.some(s => outfitSeasons.includes(s))
      if (!match) return false
    }

    return true
  })

  const hasOutfits = outfits.length > 0
  const hasResults = filtered.length > 0

  return (
    <>
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'var(--ec-text-primary)',
            color: 'var(--ec-bg-primary)',
            padding: '10px 20px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 500,
            zIndex: 999,
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            fontFamily: 'var(--font-inter), sans-serif',
          }}
        >
          {toastMessage}
        </div>
      )}

      <div className="lookbook-header">
        <h1 className="lookbook-title">
          Look<span>book</span>
        </h1>
        <div className="lookbook-header-right">
          <div className="lookbook-view-toggle">
            <button
              type="button"
              className={`lookbook-view-btn ${viewMode === 'rack' ? 'active' : ''}`}
              onClick={() => {
                setViewModeState('rack')
                localStorage.setItem('mia-lookbook-view-mode', 'rack')
              }}
              title="Visão Arara"
            >
              <span>🧥</span>
              <span className="lookbook-view-label">Arara</span>
            </button>
            <button
              type="button"
              className={`lookbook-view-btn ${viewMode === 'cards' ? 'active' : ''}`}
              onClick={() => {
                setViewModeState('cards')
                localStorage.setItem('mia-lookbook-view-mode', 'cards')
              }}
              title="Visão Cards"
            >
              <span>⊞</span>
              <span className="lookbook-view-label">Cards</span>
            </button>
          </div>
          <span className="lookbook-count">{outfits.length} outfits</span>
        </div>
      </div>

      <div className="lookbook-search-row">
        <div className="lookbook-search">
          <span className="lookbook-search-icon">🔍</span>
          <input
            type="text"
            placeholder="Buscar outfits..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="lookbook-search-input"
          />
        </div>
        <button
          className={`lookbook-filter-btn ${hasActiveFilters ? 'has-filters' : ''}`}
          onClick={() => setFilterOpen(true)}
          aria-label="Abrir filtros"
        >
          ⊟
        </button>
      </div>

      <div className="lookbook-chips">
        {QUICK_OCCASION_CHIPS.map(occ => (
          <button
            key={occ}
            className={`lookbook-chip ${activeChips.includes(occ) ? 'active' : ''}`}
            onClick={() => toggleChip(occ)}
          >
            {occ}
          </button>
        ))}
      </div>

      {!loading && (hasOutfits || history.length > 0) && (
        <div className="lookbook-diary-ribbon-wrap">
          <div className="lookbook-diary-ribbon">
            <div className="lookbook-diary-ribbon-info">
              <span className="lookbook-diary-ribbon-label">O que vesti nesta semana</span>
              <span className="lookbook-diary-ribbon-count">
                {currentWeekEntriesCount === 0
                  ? '· nenhum registro ainda'
                  : currentWeekEntriesCount === 1
                    ? '· 1 look registrado'
                    : `· ${currentWeekEntriesCount} looks registrados`}
              </span>
            </div>
            <button
              type="button"
              className="lookbook-diary-ribbon-btn"
              onClick={scrollToDiary}
            >
              Ver diário ↓
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="lookbook-empty">
          <p className="lookbook-loading">Carregando...</p>
        </div>
      ) : !hasOutfits ? (
        <div className="lookbook-empty">
          <h2 className="lookbook-empty-title">Nenhum outfit aqui ainda.</h2>
          <p className="lookbook-empty-sub">
            Gere outfits com a Mia e salve os que gostar.
          </p>
          <Link href="/mia" className="lookbook-empty-cta">
            Gerar outfits
          </Link>
        </div>
      ) : !hasResults ? (
        <div className="lookbook-empty">
          <h2 className="lookbook-empty-title">Nenhum outfit encontrado.</h2>
          <p className="lookbook-empty-sub">
            Tente outro termo de busca ou ajuste os filtros.
          </p>
        </div>
      ) : viewMode === 'rack' ? (
        <OutfitRack
          outfits={filtered}
          pieces={pieces}
          usageByOutfit={usageByOutfit}
          pendingOutfitId={pendingOutfitId}
          onToggleUseToday={(outfit) => toggleUseToday(outfit)}
          onDelete={confirmDelete}
          onNavigate={(id) => router.push(`/lookbook/${id}`)}
        />
      ) : (
        <div className="lookbook-list">
          {filtered.map(outfit => {
            const outfitPieces = outfit.pieces
              .map(id => pieces[id])
              .filter(Boolean)

            return (
              <OutfitCard
                key={outfit.id}
                outfit={outfit}
                outfitPieces={outfitPieces}
                activePiece={activePieces[outfit.id] ?? 0}
                usageSummary={usageByOutfit[outfit.id]}
                isUsePending={pendingOutfitId === outfit.id}
                onActivePieceChange={(index) => {
                  setActivePieces(prev => ({ ...prev, [outfit.id]: index }))
                }}
                onToggleUseToday={(item) => void handleCardToggleUseToday(item)}
                onDelete={confirmDelete}
                onNavigate={(id) => router.push(`/lookbook/${id}`)}
              />
            )
          })}
        </div>
      )}

      {!loading && (hasOutfits || history.length > 0) && (
        <OutfitWeeklyDiary
          history={history}
          outfits={outfits}
          pieces={pieces}
          loading={historyLoading}
          pendingOutfitId={pendingOutfitId}
          pendingEntryId={pendingEntryId}
          onLogOutfit={logOutfitWear}
          onRemoveEntry={async (entryId) => {
            const removed = await removeHistoryEntry(entryId)
            if (removed) showToast('Registro removido do histórico.')
            return removed
          }}
        />
      )}

      <LookbookFiltersDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onReset={resetFilters}
        filters={filters}
        setFilters={setFilters}
        filteredCount={filtered.length}
      />
    </>
  )
}
