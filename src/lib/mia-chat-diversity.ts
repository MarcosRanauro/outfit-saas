export interface ClosetPieceForPrompt {
  id: string
  name: string
  category?: string | null
  color?: string | null
  color_secondary?: string | null
  brand?: string | null
  fit?: string | null
  style_type?: string | null
  season?: string | null
  description?: string | null
  notes?: string | null
}

export interface SavedOutfitSummary {
  id: string
  name: string
  pieces?: string[] | null
}

export interface OutfitHistorySummary {
  id: string
  outfit_id?: string | null
  worn_at?: string | null
  occasion?: string | null
  outfits?: {
    id?: string
    name?: string | null
    pieces?: string[] | null
  } | null
}

export interface OutfitPieceReference {
  piece_ids?: string[]
  pieces?: ReadonlyArray<{ id: string }>
}

const DESCRIPTION_MAX_CHARS = 120
const NOTES_MAX_CHARS = 80
const MAX_REPEATED_PIECES_SUMMARY = 8

/** Embaralha uma lista via Fisher-Yates sem mutar o array original. */
export function shuffleArray<T>(
  items: readonly T[],
  randomFn: () => number = Math.random
): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const raw = randomFn()
    const bounded = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999999) : 0
    const j = Math.floor(bounded * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/** Normaliza espaços e trunca texto longo para caber de forma compacta no prompt. */
export function truncatePromptText(
  value: string | null | undefined,
  maxLength: number
): string | null {
  if (!value) return null
  const normalized = value.replace(/\s+/g, ' ').trim()
  if (!normalized) return null
  if (normalized.length <= maxLength) return normalized
  if (maxLength <= 1) return normalized.slice(0, Math.max(0, maxLength))
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`
}

/** Formata uma peça do closet incluindo cor secundária, descrição e notas quando presentes. */
export function formatClosetPieceLine(piece: ClosetPieceForPrompt): string {
  const colorParts = [piece.color?.trim(), piece.color_secondary?.trim()].filter(
    (part): part is string => Boolean(part)
  )
  const colorSegment = colorParts.length > 0 ? ` — ${colorParts.join(' / ')}` : ''
  const brandSegment = piece.brand ? ` (${piece.brand})` : ''
  const fitSegment = piece.fit ? ` | Fit: ${piece.fit}` : ''
  const styleSegment = piece.style_type ? ` | Estilo: ${piece.style_type}` : ''
  const seasonSegment = piece.season ? ` | Estação: ${piece.season}` : ''

  const description = truncatePromptText(piece.description, DESCRIPTION_MAX_CHARS)
  const descriptionSegment = description ? ` | Desc: ${description}` : ''

  const notes = truncatePromptText(piece.notes, NOTES_MAX_CHARS)
  const notesSegment = notes ? ` | Notas: ${notes}` : ''

  return `  · [ID: ${piece.id}] ${piece.name}${colorSegment}${brandSegment}${fitSegment}${styleSegment}${seasonSegment}${descriptionSegment}${notesSegment}`
}

/** Agrupa por categoria e embaralha tanto categorias quanto peças sem mutar a entrada. */
export function buildShuffledClosetContext(
  pieces: readonly ClosetPieceForPrompt[],
  randomFn: () => number = Math.random
): string {
  if (pieces.length === 0) return ''

  const categorized = new Map<string, ClosetPieceForPrompt[]>()
  for (const piece of pieces) {
    const category = piece.category?.trim() || 'Outros'
    const existing = categorized.get(category)
    if (existing) {
      existing.push(piece)
    } else {
      categorized.set(category, [piece])
    }
  }

  const shuffledCategories = shuffleArray(Array.from(categorized.entries()), randomFn)

  return shuffledCategories
    .map(([category, items]) => {
      const shuffledItems = shuffleArray(items, randomFn)
      const itemsList = shuffledItems.map(formatClosetPieceLine).join('\n')
      return `${category.toUpperCase()}:\n${itemsList}`
    })
    .join('\n\n')
}

/**
 * Monta bloco compacto com looks salvos, histórico de uso recente e peças mais repetidas
 * para evitar combinações idênticas e incentivar peças menos usadas do closet.
 */
export function buildRecentUsageBlock(options: {
  pieces: readonly ClosetPieceForPrompt[]
  savedOutfits?: readonly SavedOutfitSummary[] | null
  outfitHistory?: readonly OutfitHistorySummary[] | null
}): string {
  const { pieces, savedOutfits, outfitHistory } = options
  const pieceById = new Map(pieces.map((p) => [p.id, p]))
  const outfitById = new Map((savedOutfits || []).map((o) => [o.id, o]))
  const pieceCounts = new Map<string, number>()

  const formatPieceRef = (id: string) => {
    const piece = pieceById.get(id)
    return piece ? `${piece.name} [${id}]` : id
  }

  const countPieces = (pieceIds: readonly string[]) => {
    for (const rawId of pieceIds) {
      const id = rawId.trim()
      if (!id) continue
      pieceCounts.set(id, (pieceCounts.get(id) ?? 0) + 1)
    }
  }

  const wornLines: string[] = []
  for (const entry of outfitHistory || []) {
    const linkedOutfit =
      entry.outfits ?? (entry.outfit_id ? outfitById.get(entry.outfit_id) : undefined)
    const pieceIds = (linkedOutfit?.pieces || []).filter(Boolean)
    if (pieceIds.length === 0 && !linkedOutfit?.name) continue

    countPieces(pieceIds)
    const dateLabel = entry.worn_at || 'recente'
    const nameLabel = linkedOutfit?.name || 'Look usado'
    const occasionLabel = entry.occasion ? ` (${entry.occasion})` : ''
    const piecesLabel =
      pieceIds.length > 0 ? ` — peças: ${pieceIds.map(formatPieceRef).join(', ')}` : ''
    wornLines.push(`- Uso em ${dateLabel}: ${nameLabel}${occasionLabel}${piecesLabel}`)
  }

  const savedLines: string[] = []
  for (const outfit of savedOutfits || []) {
    const pieceIds = (outfit.pieces || []).filter(Boolean)
    countPieces(pieceIds)
    const piecesLabel =
      pieceIds.length > 0 ? ` — peças: ${pieceIds.map(formatPieceRef).join(', ')}` : ''
    savedLines.push(`- Look salvo "${outfit.name}"${piecesLabel}`)
  }

  if (wornLines.length === 0 && savedLines.length === 0) {
    return ''
  }

  const repeatedPieces = Array.from(pieceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .filter(([, count]) => count >= 2)
    .slice(0, MAX_REPEATED_PIECES_SUMMARY)

  const sections: string[] = [
    'COMBINAÇÕES JÁ SALVAS OU USADAS RECENTEMENTE (NÃO repita combinações idênticas e priorize peças do closet pouco usadas):',
  ]

  if (wornLines.length > 0) {
    sections.push('Usados recentemente:\n' + wornLines.join('\n'))
  }

  if (savedLines.length > 0) {
    sections.push('Salvos no Lookbook:\n' + savedLines.join('\n'))
  }

  if (repeatedPieces.length > 0) {
    const summary = repeatedPieces
      .map(([id, count]) => `${formatPieceRef(id)} (${count}x)`)
      .join(', ')
    sections.push(`Peças mais repetidas recentemente (dê descanso a elas): ${summary}`)
  }

  return sections.join('\n')
}

export const MAX_HISTORY_MESSAGES = 20
export const MAX_HISTORY_CHARS = 4000

/** Anexa os IDs sugeridos ao conteúdo enviado no history para evitar repetição entre turnos, respeitando o limite máximo. */
export function appendSuggestedPieceIdsToHistoryContent(
  content: string,
  outfits?: ReadonlyArray<OutfitPieceReference> | null,
  maxChars = MAX_HISTORY_CHARS
): string {
  if (maxChars <= 0) return ''

  if (!outfits || outfits.length === 0) {
    return content.length <= maxChars ? content : content.slice(0, maxChars)
  }

  const seen = new Set<string>()
  const pieceIds: string[] = []

  for (const outfit of outfits) {
    const ids =
      outfit.pieces && outfit.pieces.length > 0
        ? outfit.pieces.map((p) => p.id)
        : outfit.piece_ids || []

    for (const rawId of ids) {
      const id = rawId.trim()
      if (!id || seen.has(id)) continue
      seen.add(id)
      pieceIds.push(id)
    }
  }

  if (pieceIds.length === 0) {
    return content.length <= maxChars ? content : content.slice(0, maxChars)
  }

  const suffix = `\n[Peças já sugeridas nesta resposta: ${pieceIds.join(', ')}]`
  if (suffix.length >= maxChars) {
    return suffix.slice(0, maxChars)
  }

  const availableForContent = maxChars - suffix.length
  const trimmedContent =
    content.length <= availableForContent
      ? content
      : `${content.slice(0, Math.max(0, availableForContent - 1)).trimEnd()}…`

  return `${trimmedContent}${suffix}`
}
