'use client'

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
  editing: boolean
  saving: boolean
  onStartEditing: () => void
  onSaveAll: () => void
  onOpenAvatarCrop: () => void
  onNavigate: (path: string) => void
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
  editing,
  saving,
  onStartEditing,
  onSaveAll,
  onOpenAvatarCrop,
  onNavigate,
}: ProfileHeaderProps) {
  return (
    <>
      <header className="perfil-header">
        <h1 className="perfil-title">Perfil</h1>
        {editing ? (
          <button
            type="button"
            className="perfil-save-btn"
            onClick={onSaveAll}
            disabled={saving}
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        ) : (
          <button type="button" className="perfil-edit-btn" onClick={onStartEditing}>
            Editar
          </button>
        )}
      </header>

      <div className="perfil-avatar-section">
        <div className="perfil-avatar-wrap">
          {profile?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="perfil-avatar"
              src={`${profile.avatar_url}?v=${avatarVersion}`}
              alt="Avatar"
            />
          ) : (
            <div className="perfil-avatar-placeholder">
              <span className="perfil-avatar-initial">{avatarInitial}</span>
            </div>
          )}
          <button
            type="button"
            className="perfil-avatar-edit"
            onClick={onOpenAvatarCrop}
            aria-label="Editar foto"
          >
            ✎
          </button>
        </div>
        <span className="perfil-user-name">{profile?.name || 'Usuário'}</span>
        <span className="perfil-user-email">{email}</span>
      </div>

      <div className="perfil-stats">
        <button type="button" className="perfil-stat" onClick={() => onNavigate('/closet')}>
          <span className="perfil-stat-num">{piecesCount}</span>
          <span className="perfil-stat-label">Peças</span>
        </button>
        <button type="button" className="perfil-stat" onClick={() => onNavigate('/lookbook')}>
          <span className="perfil-stat-num">{outfitsCount}</span>
          <span className="perfil-stat-label">Outfits</span>
        </button>
        <div className="perfil-stat perfil-stat--static">
          <span className="perfil-stat-num">{stylesCount}</span>
          <span className="perfil-stat-label">Estilos</span>
        </div>
      </div>

      <section className="perfil-section">
        <span className="perfil-section-label">Destaques</span>
        <div className="perfil-highlights">
          {lastPiece ? (
            <button
              type="button"
              className="perfil-highlight"
              onClick={() => onNavigate(`/closet/${lastPiece.id}`)}
            >
              {lastPiece.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="perfil-highlight-img" src={lastPiece.photo_url} alt={lastPiece.name} />
              ) : (
                <div className="perfil-highlight-img perfil-highlight-img--empty">👕</div>
              )}
              <div className="perfil-highlight-info">
                <span className="perfil-highlight-type">Última peça</span>
                <span className="perfil-highlight-name">{lastPiece.name}</span>
              </div>
            </button>
          ) : (
            <div className="perfil-highlight perfil-highlight--empty">
              <div className="perfil-highlight-img perfil-highlight-img--empty">—</div>
              <div className="perfil-highlight-info">
                <span className="perfil-highlight-type">Última peça</span>
                <span className="perfil-highlight-name">Nenhuma peça</span>
              </div>
            </div>
          )}

          {lastOutfit ? (
            <button
              type="button"
              className="perfil-highlight"
              onClick={() => onNavigate(`/lookbook/${lastOutfit.id}`)}
            >
              {lastOutfit.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="perfil-highlight-img" src={lastOutfit.photo_url} alt={lastOutfit.name} />
              ) : (
                <div className="perfil-highlight-img perfil-highlight-img--empty">✦</div>
              )}
              <div className="perfil-highlight-info">
                <span className="perfil-highlight-type">Último outfit</span>
                <span className="perfil-highlight-name">{lastOutfit.name}</span>
              </div>
            </button>
          ) : (
            <div className="perfil-highlight perfil-highlight--empty">
              <div className="perfil-highlight-img perfil-highlight-img--empty">—</div>
              <div className="perfil-highlight-info">
                <span className="perfil-highlight-type">Último outfit</span>
                <span className="perfil-highlight-name">Nenhum outfit</span>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
