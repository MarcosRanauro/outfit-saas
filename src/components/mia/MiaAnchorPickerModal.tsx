'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { CATEGORY_GROUPS, type GroupKey } from '@/config/piece-options'
import {
  clearAnchorPiecesInStorage,
  MAX_ANCHOR_PIECES,
  removeAnchorPieceFromStorage,
  toAnchorPiece,
  toggleAnchorPieceInStorage,
  type AnchorPiece,
} from '@/lib/anchor-pieces'
import {
  filterClosetPiecesForPicker,
  type PickerClosetPiece,
} from '@/lib/mia-filters'

interface MiaAnchorPickerModalProps {
  isOpen: boolean
  onClose: () => void
  pieces: PickerClosetPiece[]
  loadingPieces: boolean
  anchorPieces: AnchorPiece[]
  onAnchorsChange: (nextPieces: AnchorPiece[]) => void
}

interface PickerNotice {
  type: 'info' | 'warning'
  text: string
}

const GROUP_KEYS = Object.keys(CATEGORY_GROUPS) as GroupKey[]

export default function MiaAnchorPickerModal({
  isOpen,
  onClose,
  pieces,
  loadingPieces,
  anchorPieces,
  onAnchorsChange,
}: MiaAnchorPickerModalProps) {
  const [query, setQuery] = useState('')
  const [selectedGroup, setSelectedGroup] = useState<GroupKey>('Todos')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [notice, setNotice] = useState<PickerNotice | null>(null)

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const selectedIds = useMemo(
    () => new Set(anchorPieces.map((item) => item.id)),
    [anchorPieces]
  )

  const availableCategories = useMemo(() => {
    if (selectedGroup === 'Todos') return []
    const groupCategories = CATEGORY_GROUPS[selectedGroup]
    const present = new Set(pieces.map((p) => p.category))
    return groupCategories.filter((cat) => present.has(cat))
  }, [pieces, selectedGroup])

  const filteredPieces = useMemo(
    () =>
      filterClosetPiecesForPicker(pieces, {
        query,
        group: selectedGroup,
        category: selectedCategory,
      }),
    [pieces, query, selectedGroup, selectedCategory]
  )

  if (!isOpen) return null

  function handleSelectGroup(group: GroupKey) {
    setSelectedGroup(group)
    setSelectedCategory(null)
  }

  function handleTogglePiece(piece: PickerClosetPiece) {
    const result = toggleAnchorPieceInStorage(toAnchorPiece(piece))

    if (result.action === 'limit_reached') {
      setNotice({
        type: 'warning',
        text: 'Máximo de 2 peças âncora de categorias diferentes. Remova uma peça ativa para trocar.',
      })
      return
    }

    onAnchorsChange(result.pieces)

    if (result.action === 'replaced') {
      setNotice({
        type: 'info',
        text: `Substituiu "${result.replacedPiece?.name || 'peça anterior'}" (mesma categoria).`,
      })
      return
    }

    setNotice(null)
  }

  function handleRemoveAnchor(pieceId: string) {
    const next = removeAnchorPieceFromStorage(pieceId)
    onAnchorsChange(next)
    setNotice(null)
  }

  function handleClearAll() {
    const next = clearAnchorPiecesInStorage()
    onAnchorsChange(next)
    setNotice(null)
  }

  function handleResetFilters() {
    setQuery('')
    setSelectedGroup('Todos')
    setSelectedCategory(null)
  }

  return (
    <div
      className="mia-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mia-anchor-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="mia-modal-sheet mia-anchor-modal">
        <div className="mia-modal-header">
          <div>
            <h2 id="mia-anchor-picker-title" className="mia-modal-title">
              Peças âncora ({anchorPieces.length}/{MAX_ANCHOR_PIECES})
            </h2>
            <p className="mia-modal-sub">
              Escolha até 2 peças de categorias diferentes para basear os looks.
            </p>
          </div>
          <button
            type="button"
            className="mia-modal-close"
            onClick={onClose}
            aria-label="Fechar seletor de peças âncora"
          >
            ✕
          </button>
        </div>

        {/* Peças selecionadas no momento */}
        {anchorPieces.length > 0 && (
          <div className="mia-picker-selected-bar">
            <div className="mia-picker-selected-chips">
              {anchorPieces.map((anchor) => (
                <div key={anchor.id} className="mia-picker-selected-chip">
                  <span className="mia-picker-selected-name">
                    {anchor.name || 'Peça selecionada'}
                  </span>
                  <button
                    type="button"
                    className="mia-picker-selected-remove"
                    aria-label={`Remover ${anchor.name || 'peça âncora'}`}
                    onClick={() => handleRemoveAnchor(anchor.id)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="mia-picker-clear-btn"
              onClick={handleClearAll}
            >
              Limpar
            </button>
          </div>
        )}

        {/* Feedback de limite ou substituição por categoria */}
        {notice && (
          <div
            className={`mia-picker-notice mia-picker-notice--${notice.type}`}
            role={notice.type === 'warning' ? 'alert' : 'status'}
          >
            {notice.text}
          </div>
        )}

        {/* Busca e filtros de categoria */}
        <div className="mia-picker-controls">
          <div className="mia-picker-search-wrap">
            <input
              type="search"
              className="mia-picker-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, cor ou marca..."
              aria-label="Buscar peças do closet por nome, cor ou marca"
            />
            {query && (
              <button
                type="button"
                className="mia-picker-search-clear"
                onClick={() => setQuery('')}
                aria-label="Limpar busca"
              >
                ×
              </button>
            )}
          </div>

          <div className="mia-picker-groups" role="tablist" aria-label="Filtrar por grupo de categoria">
            {GROUP_KEYS.map((group) => (
              <button
                key={group}
                type="button"
                role="tab"
                aria-selected={selectedGroup === group}
                className={`mia-picker-pill${selectedGroup === group ? ' active' : ''}`}
                onClick={() => handleSelectGroup(group)}
              >
                {group}
              </button>
            ))}
          </div>

          {availableCategories.length > 1 && (
            <div className="mia-picker-categories" aria-label="Filtrar por categoria">
              <button
                type="button"
                className={`mia-picker-subpill${selectedCategory === null ? ' active' : ''}`}
                onClick={() => setSelectedCategory(null)}
              >
                Todas
              </button>
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`mia-picker-subpill${selectedCategory === cat ? ' active' : ''}`}
                  onClick={() =>
                    setSelectedCategory((prev) => (prev === cat ? null : cat))
                  }
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Lista / Grid de peças */}
        <div className="mia-picker-body">
          {loadingPieces ? (
            <div className="mia-picker-empty">Carregando peças do seu closet...</div>
          ) : pieces.length === 0 ? (
            <div className="mia-picker-empty">
              <p>Seu closet ainda não tem peças cadastradas.</p>
              <Link href="/closet/nova-peca" className="mia-picker-empty-link">
                Adicionar peça no Closet
              </Link>
            </div>
          ) : filteredPieces.length === 0 ? (
            <div className="mia-picker-empty">
              <p>Nenhuma peça encontrada para esse filtro.</p>
              <button
                type="button"
                className="mia-picker-reset-btn"
                onClick={handleResetFilters}
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="mia-picker-grid">
              {filteredPieces.map((piece) => {
                const isSelected = selectedIds.has(piece.id)
                return (
                  <button
                    key={piece.id}
                    type="button"
                    aria-pressed={isSelected}
                    className={`mia-picker-card${isSelected ? ' selected' : ''}`}
                    onClick={() => handleTogglePiece(piece)}
                  >
                    <div className="mia-picker-thumb">
                      <div className="mia-picker-img-wrap">
                        {piece.photo_url ? (
                          <Image
                            src={piece.photo_url}
                            alt={piece.name}
                            fill
                            sizes="(max-width: 640px) 44vw, 150px"
                            className="mia-picker-img"
                            style={{ objectFit: 'contain' }}
                          />
                        ) : (
                          <span className="mia-picker-fallback" aria-hidden="true">
                            ✦
                          </span>
                        )}
                      </div>
                      {isSelected && (
                        <span className="mia-picker-badge">✓ Âncora</span>
                      )}
                    </div>
                    <div className="mia-picker-meta">
                      <span className="mia-picker-category">{piece.category}</span>
                      <span className="mia-picker-name">{piece.name}</span>
                      {piece.color && (
                        <span className="mia-picker-color">{piece.color}</span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="mia-modal-footer">
          <button type="button" className="mia-modal-primary-btn" onClick={onClose}>
            Concluir ({anchorPieces.length}/{MAX_ANCHOR_PIECES})
          </button>
        </div>
      </div>
    </div>
  )
}
