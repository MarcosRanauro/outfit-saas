'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { DEMO_PIECE_PHOTO_URL } from '@/lib/first-minute-onboarding'

interface FirstMinuteMagicModalProps {
  open: boolean
  inserting: boolean
  error: string | null
  onInsertDemoPiece: () => void
  onDismiss: () => void
}

export default function FirstMinuteMagicModal({
  open,
  inserting,
  error,
  onInsertDemoPiece,
  onDismiss,
}: FirstMinuteMagicModalProps) {
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !inserting) {
        onDismiss()
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, inserting, onDismiss])

  if (!open) return null

  return (
    <div
      className="fmm-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fmm-title"
      onClick={e => {
        if (e.target === e.currentTarget && !inserting) {
          onDismiss()
        }
      }}
    >
      <div className="fmm-dialog" onClick={e => e.stopPropagation()}>
        <button
          type="button"
          className="fmm-close-btn"
          onClick={e => {
            e.stopPropagation()
            if (!inserting) onDismiss()
          }}
          aria-label="Fechar convite de boas-vindas"
          disabled={inserting}
        >
          ✕
        </button>

        <div className="fmm-header">
          <span className="fmm-kicker">✦ First-Minute Magic</span>
          <h2 id="fmm-title" className="fmm-title">
            Veja a Mia em ação no seu closet
          </h2>
          <p className="fmm-subtitle">
            Seu armário ainda está vazio. Experimente agora com uma peça de demonstração já analisada pela Mia ou cadastre sua primeira peça real.
          </p>
        </div>

        <div className="fmm-preview-card">
          <div className="fmm-preview-thumb">
            <Image
              src={DEMO_PIECE_PHOTO_URL}
              alt="Blazer Alfaiataria Linho (Peça Demo)"
              fill
              sizes="(max-width: 480px) 92px, 112px"
              style={{ objectFit: 'cover' }}
            />
          </div>
          <div className="fmm-preview-info">
            <span className="fmm-preview-badge">✦ Análise Mia AI · Demo</span>
            <div className="fmm-preview-name">Blazer Alfaiataria Linho</div>
            <div className="fmm-preview-meta">
              Casaco / Jaqueta · Bege · Regular
            </div>
            <p className="fmm-preview-note">
              Sem custo de créditos. Você pode excluir esta peça a qualquer momento.
            </p>
          </div>
        </div>

        {error && (
          <div className="fmm-error" role="alert">
            {error}
          </div>
        )}

        <div className="fmm-actions">
          <button
            type="button"
            className="fmm-btn-primary"
            onClick={onInsertDemoPiece}
            disabled={inserting}
          >
            {inserting ? 'Adicionando peça demo...' : '✦ Testar com peça de demonstração'}
          </button>

          <Link
            href="/closet/nova-peca"
            className="fmm-btn-secondary"
            onClick={() => onDismiss()}
          >
            + Adicionar minha primeira peça
          </Link>

          <button
            type="button"
            className="fmm-btn-ghost"
            onClick={onDismiss}
            disabled={inserting}
          >
            Explorar primeiro
          </button>
        </div>
      </div>
    </div>
  )
}
