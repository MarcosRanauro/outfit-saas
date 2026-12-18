export const ANCHOR_PIECES_STORAGE_KEY = 'anchor_pieces'
export const LEGACY_ANCHOR_PIECE_STORAGE_KEY = 'anchor_piece'
export const MAX_ANCHOR_PIECES = 2

export interface AnchorPiece {
  id: string
  name?: string
  category?: string
  color?: string | null
  brand?: string | null
  photo_url?: string | null
}

export type AnchorToggleAction = 'added' | 'removed' | 'replaced' | 'limit_reached'

export interface AnchorToggleResult {
  action: AnchorToggleAction
  pieces: AnchorPiece[]
  replacedPiece?: AnchorPiece
}

const FOOTWEAR_CATEGORIES = new Set([
  'tênis',
  'tenis',
  'sapato / oxford',
  'sapato',
  'oxford',
  'bota',
  'sandália / chinelo',
  'sandalia / chinelo',
  'sandália',
  'sandalia',
  'chinelo',
  'calçado',
  'calcado',
])

const BOTTOM_CATEGORIES = new Set([
  'calça',
  'calca',
  'short / bermuda',
  'short',
  'bermuda',
  'saia',
])

const ONEPIECE_CATEGORIES = new Set([
  'vestido',
  'macacão',
  'macacao',
])

export function toAnchorPiece(piece: AnchorPiece): AnchorPiece {
  return {
    id: piece.id,
    ...(piece.name !== undefined ? { name: piece.name } : {}),
    ...(piece.category !== undefined ? { category: piece.category } : {}),
    color: piece.color ?? null,
    brand: piece.brand ?? null,
    photo_url: piece.photo_url ?? null,
  }
}

export function getAnchorCategorySlot(category?: string | null): string | null {
  const normalized = (category ?? '').trim().toLowerCase()
  if (!normalized) return null

  if (FOOTWEAR_CATEGORIES.has(normalized)) return '__slot_footwear__'
  if (BOTTOM_CATEGORIES.has(normalized)) return '__slot_bottom__'
  if (ONEPIECE_CATEGORIES.has(normalized)) return '__slot_onepiece__'
  return normalized
}

export function isSameAnchorCategory(categoryA?: string | null, categoryB?: string | null): boolean {
  const slotA = getAnchorCategorySlot(categoryA)
  const slotB = getAnchorCategorySlot(categoryB)
  return Boolean(slotA && slotB && slotA === slotB)
}

function isValidRawAnchorItem(item: unknown): item is AnchorPiece {
  return (
    typeof item === 'object' &&
    item !== null &&
    'id' in item &&
    typeof (item as { id: unknown }).id === 'string' &&
    (item as { id: string }).id.trim().length > 0
  )
}

export function sanitizeAnchorPiecesList(raw: unknown): AnchorPiece[] {
  const candidates = Array.isArray(raw) ? raw : isValidRawAnchorItem(raw) ? [raw] : []
  const result: AnchorPiece[] = []

  for (const item of candidates) {
    if (!isValidRawAnchorItem(item)) continue
    const clean = toAnchorPiece(item)
    if (result.some((existing) => existing.id === clean.id)) continue

    const sameSlotIdx = result.findIndex((existing) =>
      isSameAnchorCategory(existing.category, clean.category)
    )
    if (sameSlotIdx !== -1) {
      result[sameSlotIdx] = clean
      continue
    }

    if (result.length < MAX_ANCHOR_PIECES) {
      result.push(clean)
    }
  }

  return result
}

export function applyAnchorToggle(
  current: AnchorPiece[],
  candidate: AnchorPiece
): AnchorToggleResult {
  const cleanCandidate = toAnchorPiece(candidate)

  if (current.some((p) => p.id === cleanCandidate.id)) {
    return {
      action: 'removed',
      pieces: current.filter((p) => p.id !== cleanCandidate.id),
    }
  }

  const sameCategoryIndex = current.findIndex((p) =>
    isSameAnchorCategory(p.category, cleanCandidate.category)
  )
  if (sameCategoryIndex !== -1) {
    const replacedPiece = current[sameCategoryIndex]
    const next = current.map((p, idx) => (idx === sameCategoryIndex ? cleanCandidate : p))
    return {
      action: 'replaced',
      pieces: next,
      replacedPiece,
    }
  }

  if (current.length >= MAX_ANCHOR_PIECES) {
    return {
      action: 'limit_reached',
      pieces: current,
    }
  }

  return {
    action: 'added',
    pieces: [...current, cleanCandidate],
  }
}

export function applyAnchorEnsure(
  current: AnchorPiece[],
  candidate: AnchorPiece
): AnchorPiece[] {
  const cleanCandidate = toAnchorPiece(candidate)

  const existingIndex = current.findIndex((p) => p.id === cleanCandidate.id)
  if (existingIndex !== -1) {
    return current.map((p, idx) => (idx === existingIndex ? { ...p, ...cleanCandidate } : p))
  }

  const sameCategoryIndex = current.findIndex((p) =>
    isSameAnchorCategory(p.category, cleanCandidate.category)
  )
  if (sameCategoryIndex !== -1) {
    return current.map((p, idx) => (idx === sameCategoryIndex ? cleanCandidate : p))
  }

  if (current.length < MAX_ANCHOR_PIECES) {
    return [...current, cleanCandidate]
  }

  // Se já há 2 âncoras de outras categorias, mantém a mais recente e inclui a peça clicada
  return [current[current.length - 1], cleanCandidate]
}

function resolveStorage(storage?: Storage): Storage | null {
  if (storage) return storage
  if (typeof window === 'undefined') return null
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function writeAnchorPieces(pieces: AnchorPiece[], storage?: Storage): AnchorPiece[] {
  const sanitized = sanitizeAnchorPiecesList(pieces)
  const target = resolveStorage(storage)
  if (!target) return sanitized

  try {
    if (sanitized.length === 0) {
      target.removeItem(ANCHOR_PIECES_STORAGE_KEY)
    } else {
      target.setItem(ANCHOR_PIECES_STORAGE_KEY, JSON.stringify(sanitized))
    }
    target.removeItem(LEGACY_ANCHOR_PIECE_STORAGE_KEY)
  } catch {}

  return sanitized
}

export function readAnchorPieces(storage?: Storage): AnchorPiece[] {
  const target = resolveStorage(storage)
  if (!target) return []

  try {
    const savedList = target.getItem(ANCHOR_PIECES_STORAGE_KEY)
    if (savedList !== null) {
      const parsed = JSON.parse(savedList)
      const sanitized = sanitizeAnchorPiecesList(parsed)
      target.removeItem(LEGACY_ANCHOR_PIECE_STORAGE_KEY)
      return sanitized
    }
  } catch {
    try {
      target.removeItem(ANCHOR_PIECES_STORAGE_KEY)
    } catch {}
  }

  try {
    const legacySaved = target.getItem(LEGACY_ANCHOR_PIECE_STORAGE_KEY)
    if (legacySaved !== null) {
      const parsed = JSON.parse(legacySaved)
      const migrated = sanitizeAnchorPiecesList(parsed)
      writeAnchorPieces(migrated, target)
      return migrated
    }
  } catch {
    try {
      target.removeItem(LEGACY_ANCHOR_PIECE_STORAGE_KEY)
    } catch {}
  }

  return []
}

export function toggleAnchorPieceInStorage(
  candidate: AnchorPiece,
  storage?: Storage
): AnchorToggleResult {
  const current = readAnchorPieces(storage)
  const result = applyAnchorToggle(current, candidate)
  if (result.action !== 'limit_reached') {
    result.pieces = writeAnchorPieces(result.pieces, storage)
  }
  return result
}

export function ensureAnchorPieceInStorage(
  candidate: AnchorPiece,
  storage?: Storage
): AnchorPiece[] {
  const current = readAnchorPieces(storage)
  const next = applyAnchorEnsure(current, candidate)
  return writeAnchorPieces(next, storage)
}

export function removeAnchorPieceFromStorage(
  pieceId: string,
  storage?: Storage
): AnchorPiece[] {
  const current = readAnchorPieces(storage)
  const next = current.filter((p) => p.id !== pieceId)
  return writeAnchorPieces(next, storage)
}

export function clearAnchorPiecesInStorage(storage?: Storage): AnchorPiece[] {
  return writeAnchorPieces([], storage)
}
