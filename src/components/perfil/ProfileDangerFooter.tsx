'use client'

import Link from 'next/link'

interface ProfileDangerFooterProps {
  isPro: boolean
  deleteOpen: boolean
  deleteConfirm: string
  deleteLoading: boolean
  deleteError: string
  onLogout: () => void
  onOpenDelete: () => void
  onCloseDelete: () => void
  onDeleteConfirmChange: (value: string) => void
  onConfirmDelete: () => void
}

export default function ProfileDangerFooter({
  isPro,
  deleteOpen,
  deleteConfirm,
  deleteLoading,
  deleteError,
  onLogout,
  onOpenDelete,
  onCloseDelete,
  onDeleteConfirmChange,
  onConfirmDelete,
}: ProfileDangerFooterProps) {
  return (
    <>
      <footer className="perfil-footer">
        <nav className="perfil-links" aria-label="Links institucionais">
          <Link href="/sobre" className="perfil-link">Sobre</Link>
          <Link href="/faq" className="perfil-link">FAQ</Link>
          <Link href="/termos" className="perfil-link">Termos</Link>
          <Link href="/privacidade" className="perfil-link">Privacidade</Link>
        </nav>

        <div className="perfil-footer-actions">
          <button type="button" className="perfil-logout" onClick={onLogout}>
            Sair da conta
          </button>
          <button type="button" className="perfil-delete-link" onClick={onOpenDelete}>
            Excluir conta (LGPD)
          </button>
        </div>
      </footer>

      {deleteOpen && (
        <div className="perfil-delete-overlay" onClick={onCloseDelete}>
          <div
            className="perfil-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="perfil-delete-title"
            onClick={e => e.stopPropagation()}
          >
            <span className="perfil-card-eyebrow">Zona de exclusão · LGPD</span>
            <h2 id="perfil-delete-title" className="perfil-delete-title">Excluir conta</h2>
            <p className="perfil-delete-text">
              Esta ação é <strong>irreversível</strong>. Vamos remover permanentemente suas peças, outfits, wishlist e fotos
              {isPro ? ' e cancelar sua assinatura Pro imediatamente' : ''}.
            </p>
            <label className="perfil-delete-label" htmlFor="perfil-delete-input">
              Digite APAGAR para confirmar
            </label>
            <input
              id="perfil-delete-input"
              className="perfil-delete-input"
              value={deleteConfirm}
              onChange={e => onDeleteConfirmChange(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              disabled={deleteLoading}
            />
            {deleteError && <p className="perfil-delete-error">{deleteError}</p>}
            <div className="perfil-delete-actions">
              <button
                type="button"
                className="perfil-delete-cancel"
                onClick={onCloseDelete}
                disabled={deleteLoading}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="perfil-delete-confirm"
                onClick={onConfirmDelete}
                disabled={deleteLoading || deleteConfirm !== 'APAGAR'}
              >
                {deleteLoading ? 'Excluindo...' : 'Excluir definitivamente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
