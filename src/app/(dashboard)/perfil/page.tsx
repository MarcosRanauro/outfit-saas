'use client'

import AvatarCrop from '@/components/ui/AvatarCrop'
import StudioCreditsModal from '@/components/closet/StudioCreditsModal'
import ProfileHeader from '@/components/perfil/ProfileHeader'
import ProfilePersonalForm from '@/components/perfil/ProfilePersonalForm'
import ProfilePlanCard from '@/components/perfil/ProfilePlanCard'
import ProfileDangerFooter from '@/components/perfil/ProfileDangerFooter'
import { useProfileData } from '@/hooks/useProfileData'
import '../../perfil.css'

export default function PerfilPage() {
  const p = useProfileData()

  if (p.loading) {
    return (
      <div className="perfil-loading">
        <span className="perfil-loading-text">Carregando perfil...</span>
      </div>
    )
  }

  return (
    <div className="perfil-page">
      <div className="perfil-container">
        <ProfileHeader
          profile={p.profile}
          email={p.email}
          avatarVersion={p.avatarVersion}
          avatarInitial={p.avatarInitial}
          piecesCount={p.piecesCount}
          outfitsCount={p.outfitsCount}
          stylesCount={p.stylesCount}
          lastPiece={p.lastPiece}
          lastOutfit={p.lastOutfit}
          isPro={p.isPro}
          trialDaysLeft={p.trialDaysLeft}
          editing={p.editing}
          saving={p.saving}
          onStartEditing={p.startEditing}
          onCancelEditing={p.cancelEditing}
          onSaveAll={() => void p.handleSaveAll()}
          onOpenAvatarCrop={() => p.setCropOpen(true)}
        />

        <div className="perfil-grid">
          <ProfilePersonalForm
            profile={p.profile}
            editing={p.editing}
            saving={p.saving}
            savedNotice={p.savedNotice}
            inlineField={p.inlineField}
            inlineInputRef={p.inlineInputRef}
            name={p.name}
            onNameChange={p.setName}
            height={p.height}
            onHeightChange={p.setHeight}
            weight={p.weight}
            onWeightChange={p.setWeight}
            editStyles={p.editStyles}
            onToggleStyle={p.toggleEditStyle}
            editCustomStyle={p.editCustomStyle}
            onEditCustomStyleChange={p.setEditCustomStyle}
            onOpenInlineField={p.openInlineField}
            onSaveInlineField={(field) => void p.saveInlineField(field)}
            onSaveAll={() => void p.handleSaveAll()}
            onCancelEditing={p.cancelEditing}
          />

          <ProfilePlanCard
            profile={p.profile}
            isPro={p.isPro}
            isUnlimited={p.isUnlimited}
            planKey={p.planKey}
            trialDaysLeft={p.trialDaysLeft}
            piecesCount={p.piecesCount}
            piecesUnlimited={p.piecesUnlimited}
            piecesLimit={p.piecesLimit}
            piecesPct={p.piecesPct}
            piecesFillClass={p.piecesFillClass}
            studioLimit={p.studioLimit}
            extraCredits={p.extraCredits}
            isLowExtraCredits={p.isLowExtraCredits}
            upgradeLoading={p.upgradeLoading}
            manageLoading={p.manageLoading}
            onUpgrade={() => void p.handleUpgrade()}
            onManageSubscription={() => void p.handleManageSubscription()}
            onOpenStudioCredits={() => p.setStudioCreditsOpen(true)}
          />
        </div>

        <ProfileDangerFooter
          isPro={p.isPro}
          deleteOpen={p.deleteOpen}
          deleteConfirm={p.deleteConfirm}
          deleteLoading={p.deleteLoading}
          deleteError={p.deleteError}
          onLogout={() => void p.handleLogout()}
          onOpenDelete={() => p.setDeleteOpen(true)}
          onCloseDelete={p.closeDeleteModal}
          onDeleteConfirmChange={p.setDeleteConfirm}
          onConfirmDelete={() => void p.handleDeleteAccount()}
        />
      </div>

      {p.cropOpen && p.profile && (
        <AvatarCrop
          userId={p.profile.id}
          onSave={p.handleAvatarSave}
          onClose={() => p.setCropOpen(false)}
        />
      )}

      <StudioCreditsModal
        isOpen={p.studioCreditsOpen}
        onClose={() => p.setStudioCreditsOpen(false)}
        isPro={p.isPro}
      />
    </div>
  )
}
