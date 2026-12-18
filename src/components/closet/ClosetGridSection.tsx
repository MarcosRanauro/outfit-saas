'use client'

import type { RefObject } from 'react'
import NextImage from 'next/image'
import type { Piece } from '@/types/app'
import type { AnchorPiece, AnchorToggleResult } from '@/lib/anchor-pieces'
import InteractiveWardrobe from '@/components/closet/InteractiveWardrobe'
import type { ClosetViewMode } from '@/components/closet/wardrobe.types'

interface ClosetGridSectionProps {
  viewMode: ClosetViewMode
  loading: boolean
  error: string | null
  filteredPieces: Piece[]
  anchorPieceIds: string[]
  onToggleAnchorPiece: (piece: Piece) => AnchorToggleResult
  onEnsureAnchorPiece: (piece: Piece) => AnchorPiece[]
  focusedPieceId: string | null
  onClearFocusedPiece: () => void
  cols: number
  hasActiveFilters: boolean
  onNavigatePiece: (pieceId: string) => void
  onFabClick: () => void
  fabRef: RefObject<HTMLButtonElement | null>
}

export default function ClosetGridSection({
  viewMode,
  loading,
  error,
  filteredPieces,
  anchorPieceIds,
  onToggleAnchorPiece,
  onEnsureAnchorPiece,
  focusedPieceId,
  onClearFocusedPiece,
  cols,
  hasActiveFilters,
  onNavigatePiece,
  onFabClick,
  fabRef,
}: ClosetGridSectionProps) {
  return (
    <>
      {error ? (
        <div className="closet-grid-placeholder">{error}</div>
      ) : viewMode === 'interactive' ? (
        loading ? (
          <div className="closet-grid-placeholder">Carregando armário...</div>
        ) : (
          <InteractiveWardrobe
            pieces={filteredPieces}
            anchorPieceIds={anchorPieceIds}
            onToggleAnchorPiece={onToggleAnchorPiece}
            onEnsureAnchorPiece={onEnsureAnchorPiece}
            focusedPieceId={focusedPieceId}
            onClearFocusedPiece={onClearFocusedPiece}
          />
        )
      ) : (
        <div
          className={cols === 1 ? 'closet-list' : 'closet-grid'}
          style={cols > 1 ? { gridTemplateColumns: `repeat(${cols}, 1fr)` } : undefined}
        >
          {loading ? (
            <div className="closet-grid-placeholder">Carregando...</div>
          ) : filteredPieces.length === 0 ? (
            <div className="closet-grid-placeholder">
              {hasActiveFilters
                ? 'Nenhuma peça encontrada.'
                : 'Seu closet está vazio.\nToque em + para adicionar.'}
            </div>
          ) : (
            filteredPieces.map(piece => (
              <div
                key={piece.id}
                className="closet-piece-card"
                onClick={() => onNavigatePiece(piece.id)}
              >
                <div className="closet-piece-photo">
                  {piece.photo_url ? (
                    <NextImage src={piece.photo_url} alt={piece.name} fill sizes="(max-width: 768px) 25vw, 20vw" />
                  ) : (
                    <div className="closet-piece-no-photo"><span>👗</span></div>
                  )}
                  {anchorPieceIds.includes(piece.id) && (
                    <div className="closet-anchor-badge" title="Peça Âncora">✦</div>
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
        onClick={onFabClick}
      >
        +
      </button>
    </>
  )
}
