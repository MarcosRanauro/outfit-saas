'use client'

import type { CSSProperties } from 'react'
import type { Piece, WishlistItem } from '@/types/app'
import ClosetOnboarding from '@/components/closet/ClosetOnboarding'
import ClosetTour from '@/components/closet/ClosetTour'
import WishlistSuggestionsModal, { type WishlistSuggestion } from '@/components/closet/WishlistSuggestionsModal'
import WishlistSavedModal from '@/components/closet/WishlistSavedModal'
import ClosetFiltersDrawer from '@/components/closet/ClosetFiltersDrawer'
import TrialExpiredModal from '@/components/ui/TrialExpiredModal'
import PieceLimitModal from '@/components/closet/PieceLimitModal'
import StudioCreditsModal from '@/components/closet/StudioCreditsModal'
import ClosetQuickAddModal, { type ClosetQuickAddModalProps } from '@/components/closet/ClosetQuickAddModal'
import FirstMinuteMagicModal from '@/components/closet/FirstMinuteMagicModal'

interface ClosetModalsProps {
  quickAddProps: ClosetQuickAddModalProps
  showTrialExpired: boolean
  onCloseTrialExpired: () => void
  wishlistModalOpen: boolean
  wishlistSuggestions: WishlistSuggestion[]
  savedSuggestionIds: number[]
  onSaveToWishlist: (suggestion: WishlistSuggestion, index: number) => void
  onCloseWishlistSuggestions: () => void
  wishlistSavedOpen: boolean
  wishlistItems: WishlistItem[]
  wishlistLoading: boolean
  onCloseWishlistSaved: () => void
  onWishlistPurchased: (item: WishlistItem) => void
  onRemoveWishlistItem: (id: string) => void
  onboardingOpen: boolean
  showNameField: boolean
  onOnboardingComplete: () => void
  tourOpen: boolean
  tourStep: number
  spotlightStyle: CSSProperties
  tooltipStyle: CSSProperties
  onTourNext: () => void
  onTourFinish: () => void
  filterOpen: boolean
  onCloseFilters: () => void
  onResetFilters: () => void
  pieces: Piece[]
  filteredCount: number
  filterCategory: string
  setFilterCategory: (v: string) => void
  filterSeason: string[]
  setFilterSeason: (v: string[]) => void
  filterStyle: string[]
  setFilterStyle: (v: string[]) => void
  filterColor: string[]
  setFilterColor: (v: string[]) => void
  filterBrand: string[]
  setFilterBrand: (v: string[]) => void
  filterFit: string[]
  setFilterFit: (v: string[]) => void
  showPieceLimitModal: boolean
  onClosePieceLimitModal: () => void
  showStudioCreditsModal: boolean
  onCloseStudioCreditsModal: () => void
  isPro: boolean
  firstMinuteOpen: boolean
  firstMinuteInserting: boolean
  firstMinuteError: string | null
  onInsertDemoPiece: () => void
  onDismissFirstMinute: () => void
}

export default function ClosetModals({
  quickAddProps,
  showTrialExpired,
  onCloseTrialExpired,
  wishlistModalOpen,
  wishlistSuggestions,
  savedSuggestionIds,
  onSaveToWishlist,
  onCloseWishlistSuggestions,
  wishlistSavedOpen,
  wishlistItems,
  wishlistLoading,
  onCloseWishlistSaved,
  onWishlistPurchased,
  onRemoveWishlistItem,
  onboardingOpen,
  showNameField,
  onOnboardingComplete,
  tourOpen,
  tourStep,
  spotlightStyle,
  tooltipStyle,
  onTourNext,
  onTourFinish,
  filterOpen,
  onCloseFilters,
  onResetFilters,
  pieces,
  filteredCount,
  filterCategory,
  setFilterCategory,
  filterSeason,
  setFilterSeason,
  filterStyle,
  setFilterStyle,
  filterColor,
  setFilterColor,
  filterBrand,
  setFilterBrand,
  filterFit,
  setFilterFit,
  showPieceLimitModal,
  onClosePieceLimitModal,
  showStudioCreditsModal,
  onCloseStudioCreditsModal,
  isPro,
  firstMinuteOpen,
  firstMinuteInserting,
  firstMinuteError,
  onInsertDemoPiece,
  onDismissFirstMinute,
}: ClosetModalsProps) {
  return (
    <>
      <ClosetQuickAddModal {...quickAddProps} />

      <TrialExpiredModal
        isOpen={showTrialExpired}
        onClose={onCloseTrialExpired}
      />

      <WishlistSuggestionsModal
        open={wishlistModalOpen}
        suggestions={wishlistSuggestions}
        savedIds={savedSuggestionIds}
        onSave={onSaveToWishlist}
        onClose={onCloseWishlistSuggestions}
      />

      <WishlistSavedModal
        open={wishlistSavedOpen}
        items={wishlistItems}
        loading={wishlistLoading}
        onClose={onCloseWishlistSaved}
        onPurchased={onWishlistPurchased}
        onRemove={onRemoveWishlistItem}
      />

      <ClosetOnboarding
        open={onboardingOpen}
        showNameField={showNameField}
        onComplete={onOnboardingComplete}
      />

      <ClosetTour
        open={tourOpen}
        step={tourStep}
        spotlightStyle={spotlightStyle}
        tooltipStyle={tooltipStyle}
        onNext={onTourNext}
        onFinish={onTourFinish}
      />

      <ClosetFiltersDrawer
        open={filterOpen}
        onClose={onCloseFilters}
        onReset={onResetFilters}
        pieces={pieces}
        filteredCount={filteredCount}
        filterCategory={filterCategory}
        setFilterCategory={setFilterCategory}
        filterSeason={filterSeason}
        setFilterSeason={setFilterSeason}
        filterStyle={filterStyle}
        setFilterStyle={setFilterStyle}
        filterColor={filterColor}
        setFilterColor={setFilterColor}
        filterBrand={filterBrand}
        setFilterBrand={setFilterBrand}
        filterFit={filterFit}
        setFilterFit={setFilterFit}
      />

      <PieceLimitModal
        isOpen={showPieceLimitModal}
        onClose={onClosePieceLimitModal}
        currentCount={pieces.length}
      />

      <StudioCreditsModal
        isOpen={showStudioCreditsModal}
        onClose={onCloseStudioCreditsModal}
        isPro={isPro}
      />

      <FirstMinuteMagicModal
        open={firstMinuteOpen}
        inserting={firstMinuteInserting}
        error={firstMinuteError}
        onInsertDemoPiece={onInsertDemoPiece}
        onDismiss={onDismissFirstMinute}
      />
    </>
  )
}
