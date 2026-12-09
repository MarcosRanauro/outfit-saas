'use client'

import { useState, type RefObject } from 'react'
import Link from 'next/link'
import { LayoutTemplate, Grid, SlidersHorizontal, RefreshCw, Search } from 'lucide-react'
import type { ClosetViewMode } from '@/components/closet/wardrobe.types'
import { evaluateGhostCredits } from '@/lib/ghost-credits'
import type { ClosetProfile, UserPlanStatus } from '@/hooks/useClosetData'
import type { WeatherData } from '@/hooks/useWeatherGeo'
import type { CategoryChipItem, CategoryChipKey } from '@/hooks/useClosetFilters'

const COL_OPTIONS = [
  { label: '2 colunas', value: 2 },
  { label: '3 colunas', value: 3 },
  { label: '4 colunas', value: 4 },
  { label: '5 colunas', value: 5 },
  { label: 'Lista', value: 1 },
]

interface ClosetHeaderProps {
  piecesCount: number
  profile: ClosetProfile | null
  userPlan: UserPlanStatus
  weather: WeatherData | null
  weatherLoading: boolean
  onRefreshWeather: () => void
  viewMode: ClosetViewMode
  onChangeViewMode: (mode: ClosetViewMode) => void
  cols: number
  onChangeCols: (cols: number) => void
  wishlistGenerating: boolean
  onGenerateWishlist: () => void
  onOpenWishlistSaved: () => void
  suggestBtnRef: RefObject<HTMLButtonElement | null>
  wishlistBtnRef: RefObject<HTMLButtonElement | null>
  activeFilterCount: number
  onOpenFilters: () => void
  search: string
  onSearchChange: (value: string) => void
  categoryChips: CategoryChipItem[]
  activeCategoryChip: CategoryChipKey
  onSelectCategoryChip: (chip: CategoryChipKey) => void
  showUpgradeBanner: boolean
  onCloseUpgradeBanner: () => void
  onOpenPieceLimitModal: () => void
  onOpenStudioCreditsModal: () => void
}

export default function ClosetHeader({
  piecesCount,
  profile,
  userPlan,
  weather,
  weatherLoading,
  onRefreshWeather,
  viewMode,
  onChangeViewMode,
  cols,
  onChangeCols,
  wishlistGenerating,
  onGenerateWishlist,
  onOpenWishlistSaved,
  suggestBtnRef,
  wishlistBtnRef,
  activeFilterCount,
  onOpenFilters,
  search,
  onSearchChange,
  categoryChips,
  activeCategoryChip,
  onSelectCategoryChip,
  showUpgradeBanner,
  onCloseUpgradeBanner,
  onOpenPieceLimitModal,
  onOpenStudioCreditsModal,
}: ClosetHeaderProps) {
  const [showColsMenu, setShowColsMenu] = useState(false)
  const ghostStatus = evaluateGhostCredits(profile)
  const isPro = userPlan === 'pro'

  return (
    <>
      {/* ─── 02. CONTEXT BAR (Fiel ao prototipo.html) ─── */}
      <section className="context-bar">
        <div className="context-left">
          <h1 className="page-title" id="main-view-title">
            <span>Meu Closet</span>
            <span className="count-chip" id="piece-count-badge">{piecesCount} peças</span>
          </h1>

          {/* Weather Context Pill */}
          <button
            type="button"
            className="weather-pill"
            onClick={onRefreshWeather}
            title="Clique para atualizar o clima em tempo real"
            aria-label="Atualizar clima em tempo real"
            disabled={weatherLoading}
          >
            <span className="weather-dot"></span>
            <span id="weather-text">
              {weather
                ? `${weather.icon} ${weather.city} · ${weather.temp}°C · ${weather.desc}`
                : weatherLoading
                ? 'Obtendo clima ao vivo...'
                : '⛅ Carregando clima...'}
            </span>
            <RefreshCw
              size={12}
              className={weatherLoading ? 'weather-spin' : ''}
              style={{ marginLeft: 2 }}
            />
          </button>
        </div>

        <div className="context-right">
          {/* Closet View Switcher (Armário Arquitetônico vs Grid) */}
          <div className="view-mode-pill" id="closet-view-pill">
            <button
              type="button"
              className={`view-btn ${viewMode === 'interactive' ? 'active' : ''}`}
              id="btn-view-wardrobe"
              onClick={() => onChangeViewMode('interactive')}
            >
              <LayoutTemplate size={14} />
              <span>Armário Tátil</span>
            </button>
            <button
              type="button"
              className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
              id="btn-view-grid"
              onClick={() => onChangeViewMode('grid')}
            >
              <Grid size={14} />
              <span>Visão Grid</span>
            </button>
          </div>

          <button
            ref={suggestBtnRef}
            className="closet-col-btn"
            onClick={onGenerateWishlist}
            disabled={wishlistGenerating || piecesCount < 3}
            title={piecesCount < 3 ? 'Adicione pelo menos 3 peças para sugestões' : 'Sugerir peças com IA'}
          >
            {wishlistGenerating ? '…' : '✦'}
          </button>
          <button
            ref={wishlistBtnRef}
            className="closet-col-btn"
            onClick={onOpenWishlistSaved}
            title="Minha Wishlist"
          >
            ♡
          </button>

          {viewMode === 'grid' && (
            <div className="closet-cols-wrap">
              <button className="closet-cols-btn" onClick={() => setShowColsMenu(p => !p)} title="Colunas do Grid">
                ⊞ ▾
              </button>
              {showColsMenu && (
                <>
                  <div className="closet-cols-backdrop" onClick={() => setShowColsMenu(false)} />
                  <div className="closet-cols-menu">
                    {COL_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        className={`closet-cols-option ${cols === opt.value ? 'active' : ''}`}
                        onClick={() => {
                          onChangeCols(opt.value)
                          setShowColsMenu(false)
                        }}
                      >
                        <span>{opt.label}</span>
                        {cols === opt.value && <span>✓</span>}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Filter Drawer Button */}
          <button
            type="button"
            className="filter-drawer-btn"
            onClick={onOpenFilters}
            aria-label="Abrir Filtros"
          >
            <SlidersHorizontal size={14} />
            <span>Filtros</span>
            {activeFilterCount > 0 && (
              <span className="filter-badge" id="active-filters-count">{activeFilterCount}</span>
            )}
          </button>
        </div>
      </section>

      {/* ─── 02.1 CLOSET BALANCE STRIP (Saldo sutil de peças e fotos) ─── */}
      <div className="closet-balance-strip">
        <button
          type="button"
          className={`closet-balance-item ${!isPro && piecesCount >= 20 ? 'limit' : ''}`}
          onClick={() => {
            if (!isPro && piecesCount >= 20) {
              onOpenPieceLimitModal()
            }
          }}
          title={!isPro ? `${piecesCount} de 20 peças do Trial cadastradas` : 'Peças ilimitadas (Plano Pro)'}
        >
          <span className="balance-dot piece-dot" />
          <span className="balance-label">Peças:</span>
          <span className="balance-val">
            {piecesCount}{!isPro ? '/20' : ' (Ilimitadas)'}
          </span>
          {!isPro && piecesCount >= 20 && (
            <span className="balance-tag-action">Upgrade</span>
          )}
        </button>

        <span className="closet-balance-divider" />

        <button
          type="button"
          className={`closet-balance-item ${ghostStatus.totalBalance === 0 ? 'empty' : ''}`}
          onClick={onOpenStudioCreditsModal}
          title="Clique para ver ou comprar fotos de estúdio adicionais"
        >
          <span className="balance-dot studio-dot" />
          <span className="balance-label">Fotos de Estúdio:</span>
          <span className="balance-val">
            {ghostStatus.totalBalance} {ghostStatus.totalBalance === 1 ? 'disponível' : 'disponíveis'}
            {isPro ? ' (mês)' : ' (trial)'}
          </span>
          {ghostStatus.extraCredits > 0 && (
            <span className="balance-extra-tag">+{ghostStatus.extraCredits} extras</span>
          )}
          <span className="balance-tag-action">+ Créditos</span>
        </button>
      </div>

      {/* ─── 03. SEARCH & CATEGORY CHIPS FILTER BAR (Fiel ao prototipo.html) ─── */}
      <div className="filter-chips-bar" id="category-filter-bar">
        <div className="search-input-box">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            id="piece-search-input"
            placeholder="Buscar por peça, cor ou marca..."
            value={search}
            onChange={e => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="Limpar busca"
            >
              ✕
            </button>
          )}
        </div>

        <div className="category-chips">
          {categoryChips.map(chip => (
            <button
              key={chip.key}
              type="button"
              className={`cat-chip ${activeCategoryChip === chip.key ? 'active' : ''}`}
              onClick={() => onSelectCategoryChip(chip.key)}
            >
              {chip.label} ({chip.count})
            </button>
          ))}
        </div>
      </div>

      {/* ─── BANNER UPGRADE ─── */}
      {showUpgradeBanner && (
        <div className="closet-upgrade-banner">
          <div className="closet-upgrade-banner-info">
            <div className="closet-upgrade-banner-title">🔒 Teste expirado</div>
            <div className="closet-upgrade-banner-sub">Seu período de teste encerrou. Faça upgrade para continuar.</div>
          </div>
          <div className="closet-upgrade-banner-actions">
            <button onClick={onCloseUpgradeBanner} className="closet-upgrade-banner-close">Fechar</button>
            <Link href="/perfil" className="closet-upgrade-btn">⚡ Upgrade Pro</Link>
          </div>
        </div>
      )}
    </>
  )
}
