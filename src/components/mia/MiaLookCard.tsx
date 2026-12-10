'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  normalizeLookTags,
  type MiaLookItem,
  type MiaLookPiece,
} from '@/lib/mia-chat-format'

interface MiaLookCardProps {
  outfit: MiaLookItem
  lookIndex: number
  totalLooks: number
  isSaved: boolean
  isSaving: boolean
  onSave: () => void
}

function formatPeriodLabel(period?: string | null): string | null {
  const cleaned = period?.trim()
  if (!cleaned) return null
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase()
}

export default function MiaLookCard({
  outfit,
  lookIndex,
  totalLooks,
  isSaved,
  isSaving,
  onSave,
}: MiaLookCardProps) {
  const pieces: MiaLookPiece[] = outfit.pieces || []
  const tags = normalizeLookTags(outfit.style_tags, outfit.occasion, 4)
  const periodLabel = formatPeriodLabel(outfit.period)
  const isSingleLook = totalLooks === 1
  const eyebrowLabel = totalLooks > 1 ? `Look ${lookIndex + 1}` : 'Look sugerido'

  const subtitleText = outfit.subtitle?.trim() || null
  const whyText = outfit.why?.trim() || null
  const showWhy = Boolean(whyText && whyText !== subtitleText)

  const imageSizes = isSingleLook
    ? '(max-width: 640px) 44vw, 176px'
    : '(max-width: 720px) 44vw, 160px'

  return (
    <article
      className={`mia-look-card${isSingleLook ? ' mia-look-card--single' : ''}`}
      aria-label={outfit.name}
    >
      <header className="mia-look-header">
        <div className="mia-look-eyebrow-row">
          <span className="mia-look-eyebrow">{eyebrowLabel}</span>
          {periodLabel && <span className="mia-look-period">{periodLabel}</span>}
        </div>

        <h3 className="mia-look-title">{outfit.name}</h3>

        {subtitleText && (
          <p className="mia-look-subtitle">{subtitleText}</p>
        )}

        {showWhy && (
          <p className="mia-look-why">{whyText}</p>
        )}

        {tags.length > 0 && (
          <div className="mia-look-tags">
            {tags.map((tag) => (
              <span key={tag} className="mia-look-tag">
                {tag}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="mia-look-pieces-section">
        {pieces.length > 0 ? (
          <>
            <div className="mia-look-pieces-label">
              {pieces.length} {pieces.length === 1 ? 'peça no look' : 'peças no look'}
            </div>
            <div
              className={`mia-look-pieces-grid${isSingleLook ? ' mia-look-pieces-grid--single' : ''}`}
            >
              {pieces.map((piece) => (
                <Link
                  key={piece.id}
                  href={`/closet/${piece.id}`}
                  className="mia-look-piece"
                >
                  <div className="mia-look-piece-thumb">
                    <div className="mia-look-piece-img-wrap">
                      {piece.photo_url ? (
                        <Image
                          src={piece.photo_url}
                          alt={piece.name}
                          fill
                          sizes={imageSizes}
                          className="mia-look-piece-img"
                          style={{ objectFit: 'contain' }}
                        />
                      ) : (
                        <span className="mia-look-piece-fallback" aria-hidden="true">
                          ✦
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mia-look-piece-meta">
                    {piece.category && (
                      <span className="mia-look-piece-category">{piece.category}</span>
                    )}
                    <span className="mia-look-piece-name">{piece.name}</span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <p className="mia-look-pieces-empty">
            Peças deste look não foram encontradas no seu closet.
          </p>
        )}
      </div>

      <footer className="mia-look-footer">
        <button
          type="button"
          className={`mia-look-save-btn${isSaved ? ' saved' : ''}${isSaving ? ' saving' : ''}`}
          onClick={onSave}
          disabled={isSaved || isSaving}
          aria-busy={isSaving}
        >
          {isSaved
            ? '✓ Salvo no Lookbook'
            : isSaving
              ? 'Salvando...'
              : '♡ Salvar no Lookbook'}
        </button>
      </footer>
    </article>
  )
}
