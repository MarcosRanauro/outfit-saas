'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import type { ClosetViewMode } from '@/components/closet/wardrobe.types'
import ClosetHeader from '@/components/closet/ClosetHeader'
import ClosetGridSection from '@/components/closet/ClosetGridSection'
import ClosetModals from '@/components/closet/ClosetModals'
import { isProfileBodyIncomplete, useClosetData } from '@/hooks/useClosetData'
import { useWeatherGeo } from '@/hooks/useWeatherGeo'
import { useClosetFilters } from '@/hooks/useClosetFilters'
import { useClosetWishlist } from '@/hooks/useClosetWishlist'
import '../../closet.css'
import '../../perfil.css'
import '../../wishlist.css'

const emptySubscribe = () => () => {}

function readStoredViewMode(): ClosetViewMode {
  if (typeof window === 'undefined') return 'interactive'
  const saved = localStorage.getItem('mia-closet-view-mode')
  return saved === 'interactive' || saved === 'grid' ? saved : 'interactive'
}

function readStoredCols(): number {
  if (typeof window === 'undefined') return 4
  const saved = localStorage.getItem('mia-closet-cols')
  if (!saved) return 4
  const parsed = parseInt(saved, 10)
  return [1, 2, 3, 4, 5].includes(parsed) ? parsed : 4
}

export default function ClosetPage() {
  const router = useRouter()
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  const {
    supabase,
    pieces,
    loading,
    error,
    profile,
    userPlan,
    anchorPieceId,
    loadData,
    addPiece,
    completeTour,
  } = useClosetData()

  const { weather, weatherLoading, fetchWeather } = useWeatherGeo()

  const {
    search,
    setSearch,
    activeGroup,
    activeCategoryChip,
    setActiveCategoryChip,
    filterOpen,
    setFilterOpen,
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
    filteredPieces,
    categoryChips,
    activeFilterCount,
    handleFiltersReset,
  } = useClosetFilters(pieces, anchorPieceId)

  // Layout preferences (hidratados via useSyncExternalStore sem setState em useEffect)
  const [viewModeState, setViewModeState] = useState<ClosetViewMode>(readStoredViewMode)
  const [colsState, setColsState] = useState<number>(readStoredCols)
  const viewMode: ClosetViewMode = mounted ? viewModeState : 'interactive'
  const cols = mounted ? colsState : 4

  // Modals & banners
  const [showUpgradeBanner, setShowUpgradeBanner] = useState(false)
  const [showTrialExpired, setShowTrialExpired] = useState(false)
  const [showPieceLimitModal, setShowPieceLimitModal] = useState(false)
  const [showStudioCreditsModal, setShowStudioCreditsModal] = useState(false)

  // Onboarding & Tour
  const [onboardingDismissed, setOnboardingDismissed] = useState(false)
  const [tourDismissed, setTourDismissed] = useState(false)
  const [tourStep, setTourStep] = useState(0)
  const [spotlightStyle, setSpotlightStyle] = useState<React.CSSProperties>({})
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({})

  const suggestBtnRef = useRef<HTMLButtonElement>(null)
  const wishlistBtnRef = useRef<HTMLButtonElement>(null)
  const fabRef = useRef<HTMLButtonElement>(null)

  const onboardingOpen = !loading && !!profile && isProfileBodyIncomplete(profile) && !onboardingDismissed
  const showNameField = !profile?.name
  const tourOpen = !loading && !!profile && !isProfileBodyIncomplete(profile) && !profile.closet_tour_completed && !tourDismissed

  const wishlist = useClosetWishlist({
    supabase,
    userPlan,
    piecesCount: pieces.length,
    onPieceAdded: addPiece,
    onTrialExpired: () => setShowTrialExpired(true),
    onUpgradeRequired: () => setShowUpgradeBanner(true),
    onPieceLimitReached: () => setShowPieceLimitModal(true),
  })

  useEffect(() => {
    if (!tourOpen) return
    const frameId = requestAnimationFrame(() => {
      const refs = [suggestBtnRef, wishlistBtnRef, fabRef]
      const el = refs[tourStep]?.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      setSpotlightStyle({ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 })
      const tooltipLeft = Math.max(10, Math.min(rect.left + rect.width / 2 - 110, window.innerWidth - 230))
      setTooltipStyle({ top: rect.bottom + 14, left: tooltipLeft })
    })
    return () => cancelAnimationFrame(frameId)
  }, [tourStep, tourOpen])

  const handleChangeViewMode = useCallback((mode: ClosetViewMode) => {
    setViewModeState(mode)
    localStorage.setItem('mia-closet-view-mode', mode)
  }, [])

  const handleChangeCols = useCallback((nextCols: number) => {
    setColsState(nextCols)
    localStorage.setItem('mia-closet-cols', String(nextCols))
  }, [])

  const handleTourFinish = useCallback(async () => {
    setTourDismissed(true)
    await completeTour()
  }, [completeTour])

  const handleTourNext = useCallback(() => {
    if (tourStep < 2) setTourStep(prev => prev + 1)
    else void handleTourFinish()
  }, [tourStep, handleTourFinish])

  const handleFabClick = useCallback(() => {
    if (userPlan === 'expired') {
      setShowUpgradeBanner(true)
      return
    }
    if (userPlan !== 'pro' && pieces.length >= 20) {
      setShowPieceLimitModal(true)
      return
    }
    router.push('/closet/nova-peca')
  }, [userPlan, pieces.length, router])

  const hasActiveFilters = Boolean(
    search || activeCategoryChip !== 'all' || activeGroup !== 'Todos' || activeFilterCount > 0
  )

  return (
    <>
      <div className="closet-page">
        <ClosetHeader
          piecesCount={pieces.length}
          profile={profile}
          userPlan={userPlan}
          weather={weather}
          weatherLoading={weatherLoading}
          onRefreshWeather={() => void fetchWeather(true)}
          viewMode={viewMode}
          onChangeViewMode={handleChangeViewMode}
          cols={cols}
          onChangeCols={handleChangeCols}
          wishlistGenerating={wishlist.wishlistGenerating}
          onGenerateWishlist={() => void wishlist.handleGenerateWishlist()}
          onOpenWishlistSaved={wishlist.openWishlistSaved}
          suggestBtnRef={suggestBtnRef}
          wishlistBtnRef={wishlistBtnRef}
          activeFilterCount={activeFilterCount}
          onOpenFilters={() => setFilterOpen(true)}
          search={search}
          onSearchChange={setSearch}
          categoryChips={categoryChips}
          activeCategoryChip={activeCategoryChip}
          onSelectCategoryChip={setActiveCategoryChip}
          showUpgradeBanner={showUpgradeBanner}
          onCloseUpgradeBanner={() => setShowUpgradeBanner(false)}
          onOpenPieceLimitModal={() => setShowPieceLimitModal(true)}
          onOpenStudioCreditsModal={() => setShowStudioCreditsModal(true)}
        />

        <ClosetGridSection
          viewMode={viewMode}
          loading={loading}
          error={error}
          filteredPieces={filteredPieces}
          anchorPieceId={anchorPieceId}
          cols={cols}
          hasActiveFilters={hasActiveFilters}
          onNavigatePiece={(pieceId) => router.push(`/closet/${pieceId}`)}
          onFabClick={handleFabClick}
          fabRef={fabRef}
        />
      </div>

      <ClosetModals
        quickAddProps={{
          open: wishlist.quickAdd.modalOpen,
          saving: wishlist.quickAdd.saving,
          name: wishlist.quickAdd.name,
          setName: wishlist.quickAdd.setName,
          category: wishlist.quickAdd.category,
          setCategory: wishlist.quickAdd.setCategory,
          color: wishlist.quickAdd.color,
          setColor: wishlist.quickAdd.setColor,
          brand: wishlist.quickAdd.brand,
          setBrand: wishlist.quickAdd.setBrand,
          photoPreview: wishlist.quickAdd.photoPreview,
          analyzing: wishlist.quickAdd.analyzing,
          aiSuggestion: wishlist.quickAdd.aiSuggestion,
          fit: wishlist.quickAdd.fit,
          setFit: wishlist.quickAdd.setFit,
          styleType: wishlist.quickAdd.styleType,
          setStyleType: wishlist.quickAdd.setStyleType,
          season: wishlist.quickAdd.season,
          setSeason: wishlist.quickAdd.setSeason,
          onPhotoChange: wishlist.quickAdd.handlePhotoChange,
          onAnalyze: () => void wishlist.quickAdd.handleAnalyze(),
          onSave: () => void wishlist.quickAdd.handleSave(),
          onClose: wishlist.quickAdd.resetModal,
        }}
        showTrialExpired={showTrialExpired}
        onCloseTrialExpired={() => setShowTrialExpired(false)}
        wishlistModalOpen={wishlist.wishlistModalOpen}
        wishlistSuggestions={wishlist.wishlistSuggestions}
        savedSuggestionIds={wishlist.savedSuggestionIds}
        onSaveToWishlist={wishlist.handleSaveToWishlist}
        onCloseWishlistSuggestions={wishlist.closeWishlistSuggestions}
        wishlistSavedOpen={wishlist.wishlistSavedOpen}
        wishlistItems={wishlist.wishlistItems}
        wishlistLoading={wishlist.wishlistLoading}
        onCloseWishlistSaved={() => wishlist.setWishlistSavedOpen(false)}
        onWishlistPurchased={wishlist.handleWishlistPurchased}
        onRemoveWishlistItem={wishlist.handleRemoveWishlistItem}
        onboardingOpen={onboardingOpen}
        showNameField={showNameField}
        onOnboardingComplete={() => {
          setOnboardingDismissed(true)
          void loadData()
        }}
        tourOpen={tourOpen}
        tourStep={tourStep}
        spotlightStyle={spotlightStyle}
        tooltipStyle={tooltipStyle}
        onTourNext={handleTourNext}
        onTourFinish={() => void handleTourFinish()}
        filterOpen={filterOpen}
        onCloseFilters={() => setFilterOpen(false)}
        onResetFilters={handleFiltersReset}
        pieces={pieces}
        filteredCount={filteredPieces.length}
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
        showPieceLimitModal={showPieceLimitModal}
        onClosePieceLimitModal={() => setShowPieceLimitModal(false)}
        showStudioCreditsModal={showStudioCreditsModal}
        onCloseStudioCreditsModal={() => setShowStudioCreditsModal(false)}
        isPro={userPlan === 'pro'}
      />
    </>
  )
}
