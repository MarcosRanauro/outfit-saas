'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { OutfitHistory } from '@/types/app'
import type { LookbookOutfit, LookbookPiece } from '@/components/lookbook/OutfitRack'
import {
  formatLocalDateISO,
  formatWeekRangeLabel,
  getWeekStartMonday,
  groupHistoryByWeek,
  shiftWeek,
} from '@/lib/outfit-history'
import type { LogOutfitWearInput } from '@/hooks/useOutfitHistory'

interface OutfitWeeklyDiaryProps {
  history: OutfitHistory[]
  outfits: LookbookOutfit[]
  pieces: Record<string, LookbookPiece>
  loading?: boolean
  pendingOutfitId?: string | null
  pendingEntryId?: string | null
  onLogOutfit: (input: LogOutfitWearInput) => Promise<OutfitHistory | null>
  onRemoveEntry: (entryId: string) => Promise<boolean>
}

export default function OutfitWeeklyDiary({
  history,
  outfits,
  pieces,
  loading = false,
  pendingOutfitId = null,
  pendingEntryId = null,
  onLogOutfit,
  onRemoveEntry,
}: OutfitWeeklyDiaryProps) {
  const [weekStart, setWeekStart] = useState<Date>(() => getWeekStartMonday(new Date()))
  const [addingDateISO, setAddingDateISO] = useState<string | null>(null)
  const [selectedOutfitId, setSelectedOutfitId] = useState<string>('')
  const [customOccasion, setCustomOccasion] = useState<string>('')

  const currentWeekISO = formatLocalDateISO(getWeekStartMonday(new Date()))
  const activeWeekISO = formatLocalDateISO(weekStart)
  const isCurrentWeek = activeWeekISO === currentWeekISO

  const outfitsById = useMemo(() => {
    const map: Record<string, LookbookOutfit> = {}
    for (const outfit of outfits) {
      map[outfit.id] = outfit
    }
    return map
  }, [outfits])

  const weekDays = useMemo(
    () => groupHistoryByWeek(history, weekStart),
    [history, weekStart]
  )

  const totalWeekEntries = useMemo(
    () => weekDays.reduce((acc, day) => acc + day.entries.length, 0),
    [weekDays]
  )

  const weekRangeLabel = useMemo(() => formatWeekRangeLabel(weekStart), [weekStart])

  function openQuickAdd(dateISO: string) {
    const defaultOutfit = outfits[0]
    setAddingDateISO(dateISO)
    setSelectedOutfitId(defaultOutfit?.id ?? '')
    setCustomOccasion(defaultOutfit?.occasion ?? '')
  }

  function handleSelectOutfitChange(nextOutfitId: string) {
    setSelectedOutfitId(nextOutfitId)
    const found = outfitsById[nextOutfitId]
    setCustomOccasion(found?.occasion ?? '')
  }

  async function handleSubmitQuickAdd(dateISO: string) {
    if (!selectedOutfitId) return
    const created = await onLogOutfit({
      outfitId: selectedOutfitId,
      wornAt: dateISO,
      occasion: customOccasion,
    })
    if (created) {
      setAddingDateISO(null)
    }
  }

  return (
    <section
      id="outfit-weekly-diary"
      className="diary-section"
      aria-labelledby="diary-section-title"
    >
      <div className="diary-header">
        <div className="diary-heading">
          <span className="diary-eyebrow">Diário de Looks</span>
          <h2 id="diary-section-title" className="diary-title">
            O que vesti nesta semana
          </h2>
          <p className="diary-subtitle">
            {totalWeekEntries === 0
              ? 'Nenhum look registrado neste período'
              : totalWeekEntries === 1
                ? '1 look registrado neste período'
                : `${totalWeekEntries} looks registrados neste período`}
          </p>
        </div>

        <div className="diary-nav">
          <div className="diary-nav-buttons">
            <button
              type="button"
              className="diary-nav-btn"
              onClick={() => setWeekStart((prev) => shiftWeek(prev, -1))}
              aria-label="Semana anterior"
            >
              ← Semana anterior
            </button>
            <button
              type="button"
              className={`diary-nav-btn diary-nav-today ${isCurrentWeek ? 'active' : ''}`}
              onClick={() => setWeekStart(getWeekStartMonday(new Date()))}
              disabled={isCurrentWeek}
            >
              Esta semana
            </button>
            <button
              type="button"
              className="diary-nav-btn"
              onClick={() => setWeekStart((prev) => shiftWeek(prev, 1))}
              aria-label="Próxima semana"
            >
              Próxima semana →
            </button>
          </div>
          <span className="diary-range-label">{weekRangeLabel}</span>
        </div>
      </div>

      {loading ? (
        <div className="diary-loading">Carregando diário da semana...</div>
      ) : (
        <div className="diary-week-grid">
          {weekDays.map((day) => {
            const isAddingHere = addingDateISO === day.dateISO

            return (
              <div
                key={day.dateISO}
                className={`diary-day-card ${day.isToday ? 'is-today' : ''} ${
                  day.entries.length > 0 ? 'has-entries' : 'is-empty'
                }`}
              >
                <div className="diary-day-header">
                  <div className="diary-day-labels">
                    <span className="diary-day-weekday">{day.weekdayShort}</span>
                    <span className="diary-day-date">{day.dayMonthLabel}</span>
                  </div>
                  {day.isToday && <span className="diary-today-pill">Hoje</span>}
                </div>

                <div className="diary-day-body">
                  {day.entries.length > 0 ? (
                    <div className="diary-entries-list">
                      {day.entries.map((entry) => {
                        const outfit = entry.outfit_id ? outfitsById[entry.outfit_id] : undefined
                        const outfitPieces = outfit
                          ? outfit.pieces.map((id) => pieces[id]).filter(Boolean)
                          : []
                        const photoPieces = outfitPieces.filter((p) => Boolean(p.photo_url))
                        const occasionLabel = entry.occasion || outfit?.occasion || null
                        const isRemoving = pendingEntryId === entry.id

                        return (
                          <article key={entry.id} className="diary-entry-card">
                            <div className="diary-entry-top">
                              <div className="diary-entry-thumbs">
                                {photoPieces.length > 0 ? (
                                  photoPieces.slice(0, 3).map((piece) => (
                                    <div key={piece.id} className="diary-piece-thumb">
                                      <Image
                                        src={piece.photo_url as string}
                                        alt={piece.name}
                                        fill
                                        sizes="40px"
                                        style={{ objectFit: 'cover', objectPosition: 'top' }}
                                      />
                                    </div>
                                  ))
                                ) : (
                                  <div className="diary-piece-thumb diary-piece-thumb-fallback" aria-hidden="true">
                                    <span>✦</span>
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                className="diary-remove-btn"
                                onClick={() => onRemoveEntry(entry.id)}
                                disabled={isRemoving}
                                aria-label={`Remover registro de ${outfit?.name ?? 'look'}`}
                                title="Remover do histórico"
                              >
                                {isRemoving ? '…' : '✕'}
                              </button>
                            </div>

                            <div className="diary-entry-info">
                              {outfit ? (
                                <Link href={`/lookbook/${outfit.id}`} className="diary-entry-link">
                                  {outfit.name}
                                </Link>
                              ) : (
                                <span className="diary-entry-deleted">Look removido</span>
                              )}
                              {occasionLabel && (
                                <span className="diary-entry-occasion">{occasionLabel}</span>
                              )}
                            </div>
                          </article>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="diary-empty-day-text">Nenhum look registrado</p>
                  )}

                  {outfits.length > 0 && !isAddingHere && (
                    <button
                      type="button"
                      className="diary-quick-add-trigger"
                      onClick={() => openQuickAdd(day.dateISO)}
                    >
                      + Registrar look
                    </button>
                  )}

                  {isAddingHere && outfits.length > 0 && (
                    <div className="diary-quick-add-form">
                      <select
                        className="diary-quick-select"
                        value={selectedOutfitId}
                        onChange={(e) => handleSelectOutfitChange(e.target.value)}
                        aria-label={`Escolher look para ${day.weekdayLabel}`}
                      >
                        {outfits.map((outfit) => (
                          <option key={outfit.id} value={outfit.id}>
                            {outfit.name}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        className="diary-quick-input"
                        value={customOccasion}
                        onChange={(e) => setCustomOccasion(e.target.value)}
                        placeholder="Ocasião (opcional)"
                        maxLength={40}
                        aria-label="Ocasião"
                      />

                      <div className="diary-quick-actions">
                        <button
                          type="button"
                          className="diary-quick-cancel"
                          onClick={() => setAddingDateISO(null)}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="diary-quick-save"
                          disabled={!selectedOutfitId || pendingOutfitId === selectedOutfitId}
                          onClick={() => handleSubmitQuickAdd(day.dateISO)}
                        >
                          {pendingOutfitId === selectedOutfitId ? 'Salvando...' : 'Salvar'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
