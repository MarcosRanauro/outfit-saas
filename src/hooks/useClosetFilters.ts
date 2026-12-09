'use client'

import { useCallback, useMemo, useState } from 'react'
import type { Piece } from '@/types/app'

export const CATEGORY_GROUPS = {
  'Todos': [] as string[],
  'Roupas': [
    'Camiseta / Blusa', 'Camisa', 'Moletom',
    'Calça', 'Short / Bermuda', 'Saia', 'Vestido',
    'Macacão', 'Casaco / Jaqueta',
  ],
  'Calçados': [
    'Tênis', 'Sapato / Oxford', 'Bota', 'Sandália / Chinelo',
  ],
  'Acessórios': [
    'Acessório', 'Relógio', 'Bolsa', 'Chapéu / Boné',
  ],
}

export type GroupKey = keyof typeof CATEGORY_GROUPS

export const CABIDEIRO_CATS = ['Camiseta / Blusa', 'Camisa', 'Moletom', 'Casaco / Jaqueta', 'Vestido', 'Macacão']
export const GAVETEIRO_CATS = ['Calça', 'Short / Bermuda', 'Saia']
export const SAPATEIRA_CATS = ['Tênis', 'Sapato / Oxford', 'Bota', 'Sandália / Chinelo']
export const ACESSORIOS_CATS = ['Acessório', 'Relógio', 'Bolsa', 'Chapéu / Boné']

export type CategoryChipKey = 'all' | 'cabideiro' | 'gaveteiro' | 'sapateira' | 'acessorios' | 'anchor'

export interface CategoryChipItem {
  key: CategoryChipKey
  label: string
  count: number
}

export const ALL_CATEGORIES = Object.values(CATEGORY_GROUPS).flat()
export const FIT_OPTIONS = ['Oversized', 'Regular', 'Slim', 'Cropped', 'A-line']
export const STYLE_TYPE_OPTIONS = ['Casual', 'Social', 'Esportivo', 'Streetwear', 'Minimalista']
export const SEASON_OPTIONS = ['Todas', 'Verão', 'Inverno', 'Meia estação']

export function useClosetFilters(pieces: Piece[], anchorPieceId: string | null) {
  const [search, setSearch] = useState('')
  const [activeGroup, setActiveGroup] = useState<GroupKey>('Todos')
  const [activeCategoryChip, setActiveCategoryChip] = useState<CategoryChipKey>('all')

  const [filterOpen, setFilterOpen] = useState(false)
  const [filterCategory, setFilterCategory] = useState('')
  const [filterSeason, setFilterSeason] = useState<string[]>([])
  const [filterStyle, setFilterStyle] = useState<string[]>([])
  const [filterColor, setFilterColor] = useState<string[]>([])
  const [filterBrand, setFilterBrand] = useState<string[]>([])
  const [filterFit, setFilterFit] = useState<string[]>([])

  const filteredPieces = useMemo(() => {
    const normalizedSearch = search.toLowerCase()

    return pieces.filter(piece => {
      let matchChip = true
      if (activeCategoryChip === 'cabideiro') matchChip = CABIDEIRO_CATS.includes(piece.category)
      else if (activeCategoryChip === 'gaveteiro') matchChip = GAVETEIRO_CATS.includes(piece.category)
      else if (activeCategoryChip === 'sapateira') matchChip = SAPATEIRA_CATS.includes(piece.category)
      else if (activeCategoryChip === 'acessorios') matchChip = ACESSORIOS_CATS.includes(piece.category)
      else if (activeCategoryChip === 'anchor') matchChip = Boolean(anchorPieceId && piece.id === anchorPieceId)

      const groupCats = CATEGORY_GROUPS[activeGroup]
      const matchGroup = activeGroup === 'Todos' || groupCats.includes(piece.category)
      const matchSearch = !normalizedSearch ||
        piece.name.toLowerCase().includes(normalizedSearch) ||
        piece.category.toLowerCase().includes(normalizedSearch) ||
        (piece.color || '').toLowerCase().includes(normalizedSearch) ||
        (piece.brand || '').toLowerCase().includes(normalizedSearch)
      const matchCategory = !filterCategory || piece.category === filterCategory
      const matchSeason = filterSeason.length === 0 ||
        filterSeason.some(s => (piece.season || '').toLowerCase().includes(s.toLowerCase()))
      const matchStyle = filterStyle.length === 0 ||
        filterStyle.some(s => (piece.style_type || '').toLowerCase().includes(s.toLowerCase()))
      const matchColor = filterColor.length === 0 ||
        filterColor.some(c => (piece.color || '').toLowerCase().includes(c.toLowerCase()))
      const matchBrand = filterBrand.length === 0 ||
        filterBrand.some(b => (piece.brand || '').toLowerCase().includes(b.toLowerCase()))
      const matchFit = filterFit.length === 0 ||
        filterFit.some(f => (piece.fit || '').toLowerCase().includes(f.toLowerCase()))

      return matchChip && matchGroup && matchSearch && matchCategory &&
        matchSeason && matchStyle && matchColor && matchBrand && matchFit
    })
  }, [
    pieces,
    anchorPieceId,
    activeCategoryChip,
    activeGroup,
    search,
    filterCategory,
    filterSeason,
    filterStyle,
    filterColor,
    filterBrand,
    filterFit,
  ])

  const categoryChips = useMemo<CategoryChipItem[]>(() => {
    const cabideiroCount = pieces.filter(p => CABIDEIRO_CATS.includes(p.category)).length
    const gaveteiroCount = pieces.filter(p => GAVETEIRO_CATS.includes(p.category)).length
    const sapateiraCount = pieces.filter(p => SAPATEIRA_CATS.includes(p.category)).length
    const acessoriosCount = pieces.filter(p => ACESSORIOS_CATS.includes(p.category)).length
    const anchorCount = anchorPieceId ? pieces.filter(p => p.id === anchorPieceId).length : 0

    return [
      { key: 'all', label: 'Todas', count: pieces.length },
      { key: 'cabideiro', label: 'Blusas & Casacos', count: cabideiroCount },
      { key: 'gaveteiro', label: 'Calças & Saias', count: gaveteiroCount },
      { key: 'sapateira', label: 'Calçados', count: sapateiraCount },
      { key: 'acessorios', label: 'Bolsas & Acessórios', count: acessoriosCount },
      { key: 'anchor', label: '📌 Peças Âncora', count: anchorCount },
    ]
  }, [pieces, anchorPieceId])

  const activeFilterCount = useMemo(() => [
    filterCategory, ...filterSeason, ...filterStyle, ...filterColor, ...filterBrand, ...filterFit,
  ].filter(Boolean).length, [filterCategory, filterSeason, filterStyle, filterColor, filterBrand, filterFit])

  const handleFiltersReset = useCallback(() => {
    setFilterCategory('')
    setFilterSeason([])
    setFilterStyle([])
    setFilterColor([])
    setFilterBrand([])
    setFilterFit([])
    setActiveGroup('Todos')
    setActiveCategoryChip('all')
  }, [])

  return {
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
  }
}
