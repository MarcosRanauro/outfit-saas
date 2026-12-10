'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Camera, ChevronRight } from 'lucide-react'
import type { LastOutfit, LastPiece, ProfileData } from '@/hooks/useProfileData'

interface ProfileHeaderProps {
  profile: ProfileData | null
  email: string
  avatarVersion: number
  avatarInitial: string
  piecesCount: number
  outfitsCount: number
  stylesCount: number
  lastPiece: LastPiece | null
  lastOutfit: LastOutfit | null
  isPro: boolean
  trialDaysLeft: number
  editing: boolean
  saving: boolean
  onStartEditing: () => void
  onCancelEditing: () => void
  onSaveAll: () => void
  onOpenAvatarCrop: () => void
}

function shouldUseUnoptimized(url: string): boolean {
  return !url.startsWith('/') && !url.includes('supabase.co')
}

export default function ProfileHeader({
  profile,
  email,
  avatarVersion,
  avatarInitial,
  piecesCount,
  outfitsCount,
  stylesCount,
  lastPiece,
  lastOutfit,
  isPro,
  trialDaysLeft,
  editing,
  saving,
  onStartEditing,
  onCancelEditing,
  onSaveAll,
  onOpenAvatarCrop,
}: ProfileHeaderProps) {
  const avatarSrc = profile?.avatar_url
    ? `${profile.avatar_url}${profile.avatar_url.includes('?') ? '&' : '?'}v=${avatarVersion}`
    : null

  const planBadgeLabel = isPro
    ? 'Pro'
    : trialDaysLeft > 0
      ? trialDaysLeft >= 15
        ? 'Trial 15 dias'
        : `Trial · ${trialDaysLeft} ${trialDaysLeft === 1 ? 'dia' : 'dias'}`
      : 'Free'

  const planBadgeTone = isPro
    ? 'perfil-plan-pill--pro'
    : trialDaysLeft > 0
      ? 'perfil-plan-pill--trial'
      : 'perfil-plan-pill--free'

  return (
    <section className="perfil-hero">
      <div className="perfil-masthead-bar">
        <span className="perfil-eyebrow">Minha conta</span>
        <div className="perfil-masthead-actions">
          {editing ? (
            <>
              <button
                type="button"
                className="perfil-btn-ghost"
                onClick={onCancelEditing}
                disabled={saving}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="perfil-btn-primary"
                onClick={onSaveAll}
                disabled={saving}
              >
                {saving ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </>
          ) : (
            <button type="button" className="perfil-btn-outline" onClick={onStartEditing}>
              Editar perfil
            </button>
          )}
        </div>
      </div>

      <div className="perfil-hero-card">
        <div className="perfil-hero-top">
          <div className="perfil-identity">
            <div className="perfil-avatar-wrap">
              {avatarSrc ? (
                <div className="perfil-avatar">
                  <Image
                    src={avatarSrc}
                    alt={profile?.name || 'Avatar do usuário'}
                    fill
                    sizes="88px"
                    unoptimized
                    className="perfil-avatar-img"
                  />
                </div>
              ) : (
                <div className="perfil-avatar-placeholder" aria-hidden="true">
                  <span className="perfil-avatar-initial">{avatarInitial}</span>
                </div>
              )}
              <button
                type="button"
                className="perfil-avatar-edit"
                onClick={onOpenAvatarCrop}
                aria-label="Alterar foto de perfil"
                title="Alterar foto de perfil"
              >
                <Camera size={13} strokeWidth={1.75} />
              </button>
            </div>

            <div className="perfil-identity-copy">
              <div className="perfil-name-row">
                <h1 className="perfil-hero-name">{profile?.name || 'Usuário'}</h1>
                <span className={`perfil-plan-pill ${planBadgeTone}`}>
                  {planBadgeLabel}
                </span>
              </div>
              <p className="perfil-user-email">{email}</p>
            </div>
          </div>

          <div className="perfil-stats" aria-label="Resumo do closet">
            <Link href="/closet" className="perfil-stat">
              <span className="perfil-stat-num">{piecesCount}</span>
              <span className="perfil-stat-label">Peças</span>
            </Link>
            <Link href="/lookbook" className="perfil-stat">
              <span className="perfil-stat-num">{outfitsCount}</span>
              <span className="perfil-stat-label">Outfits</span>
            </Link>
            <div className="perfil-stat perfil-stat--static">
              <span className="perfil-stat-num">{stylesCount}</span>
              <span className="perfil-stat-label">Estilos</span>
            </div>
          </div>
        </div>

        <div className="perfil-highlights-strip">
          {lastPiece ? (
            <Link href={`/closet/${lastPiece.id}`} className="perfil-highlight">
              <div className="perfil-highlight-thumb">
                {lastPiece.photo_url ? (
                  <Image
                    src={lastPiece.photo_url}
                    alt={lastPiece.name}
                    fill
                    sizes="56px"
                    unoptimized={shouldUseUnoptimized(lastPiece.photo_url)}
                    className="perfil-highlight-img"
                  />
                ) : (
                  <span className="perfil-highlight-empty-glyph" aria-hidden="true">◇</span>
                )}
              </div>
              <div className="perfil-highlight-info">
                <span className="perfil-highlight-type">Última peça</span>
                <span className="perfil-highlight-name">{lastPiece.name}</span>
              </div>
              <ChevronRight size={15} className="perfil-highlight-chevron" aria-hidden="true" />
            </Link>
          ) : (
            <div className="perfil-highlight perfil-highlight--empty">
              <div className="perfil-highlight-thumb">
                <span className="perfil-highlight-empty-glyph" aria-hidden="true">—</span>
              </div>
              <div className="perfil-highlight-info">
                <span className="perfil-highlight-type">Última peça</span>
                <span className="perfil-highlight-name">Nenhuma peça cadastrada</span>
              </div>
            </div>
          )}

          {lastOutfit ? (
            <Link href={`/lookbook/${lastOutfit.id}`} className="perfil-highlight">
              <div className="perfil-highlight-thumb">
                {lastOutfit.photo_url ? (
                  <Image
                    src={lastOutfit.photo_url}
                    alt={lastOutfit.name}
                    fill
                    sizes="56px"
                    unoptimized={shouldUseUnoptimized(lastOutfit.photo_url)}
                    className="perfil-highlight-img"
                  />
                ) : (
                  <span className="perfil-highlight-empty-glyph" aria-hidden="true">✦</span>
                )}
              </div>
              <div className="perfil-highlight-info">
                <span className="perfil-highlight-type">Último outfit</span>
                <span className="perfil-highlight-name">{lastOutfit.name}</span>
              </div>
              <ChevronRight size={15} className="perfil-highlight-chevron" aria-hidden="true" />
            </Link>
          ) : (
            <div className="perfil-highlight perfil-highlight--empty">
              <div className="perfil-highlight-thumb">
                <span className="perfil-highlight-empty-glyph" aria-hidden="true">—</span>
              </div>
              <div className="perfil-highlight-info">
                <span className="perfil-highlight-type">Último outfit</span>
                <span className="perfil-highlight-name">Nenhum outfit salvo</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
