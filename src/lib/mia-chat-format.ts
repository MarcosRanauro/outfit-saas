import type { z } from 'zod'
import { aiOutfitsSchema, outfitItemSchema, parseAiJson } from '@/lib/ai-schemas'

export interface MiaLookPiece {
  id: string
  name: string
  category?: string | null
  color?: string | null
  photo_url?: string | null
}

export interface MiaLookItem {
  name: string
  subtitle?: string | null
  style_tags?: string[]
  period?: string | null
  occasion?: string | null
  why?: string | null
  piece_ids?: string[]
  pieces?: MiaLookPiece[]
}

export type MiaInlineSegment =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }

export type MiaMessageBlock =
  | { type: 'paragraph'; lines: MiaInlineSegment[][] }
  | { type: 'heading'; segments: MiaInlineSegment[] }
  | { type: 'divider' }

const OUTFITS_BLOCK_REGEX = /\[MIA_OUTFITS\]([\s\S]*?)\[\/MIA_OUTFITS\]/g
const OUTFITS_DANGLING_REGEX = /\[MIA_OUTFITS\][\s\S]*$/
const DIVIDER_LINE_REGEX = /^\s*([-_*])\1{2,}\s*$/
const HEADING_LINE_REGEX = /^\s*#{1,3}\s+(.+)$/

function pushSegment(segments: MiaInlineSegment[], next: MiaInlineSegment) {
  if (next.text.length === 0) return
  const prev = segments[segments.length - 1]
  if (prev && prev.type === 'text' && next.type === 'text') {
    prev.text += next.text
    return
  }
  segments.push(next)
}

/** Faz parse seguro de trechos em negrito (`**texto**`) removendo asteriscos duplos soltos. */
export function parseInlineBold(line: string): MiaInlineSegment[] {
  const segments: MiaInlineSegment[] = []
  let pos = 0

  while (pos < line.length) {
    const openIdx = line.indexOf('**', pos)
    if (openIdx === -1) {
      pushSegment(segments, { type: 'text', text: line.slice(pos) })
      break
    }

    if (openIdx > pos) {
      pushSegment(segments, { type: 'text', text: line.slice(pos, openIdx) })
    }

    const closeIdx = line.indexOf('**', openIdx + 2)
    if (closeIdx === -1) {
      pushSegment(segments, { type: 'text', text: line.slice(openIdx + 2) })
      break
    }

    const inner = line.slice(openIdx + 2, closeIdx)
    if (inner.trim().length > 0) {
      pushSegment(segments, { type: 'bold', text: inner })
    }

    pos = closeIdx + 2
  }

  return segments
}

/** Quebra a mensagem da Mia em parágrafos, subtítulos e divisores seguros para React. */
export function parseMiaMessageBlocks(content: string): MiaMessageBlock[] {
  const normalized = content.replace(/\r\n/g, '\n').trim()
  if (!normalized) return []

  const blocks: MiaMessageBlock[] = []
  let currentLines: MiaInlineSegment[][] = []

  const flushParagraph = () => {
    if (currentLines.length > 0) {
      blocks.push({ type: 'paragraph', lines: currentLines })
      currentLines = []
    }
  }

  for (const line of normalized.split('\n')) {
    if (line.trim().length === 0) {
      flushParagraph()
      continue
    }

    if (DIVIDER_LINE_REGEX.test(line)) {
      flushParagraph()
      const lastBlock = blocks[blocks.length - 1]
      if (blocks.length > 0 && lastBlock?.type !== 'divider') {
        blocks.push({ type: 'divider' })
      }
      continue
    }

    const headingMatch = line.match(HEADING_LINE_REGEX)
    if (headingMatch) {
      flushParagraph()
      const segments = parseInlineBold(headingMatch[1].trim())
      if (segments.length > 0) {
        blocks.push({ type: 'heading', segments })
      }
      continue
    }

    const segments = parseInlineBold(line)
    if (segments.length > 0) {
      currentLines.push(segments)
    }
  }

  flushParagraph()

  while (blocks.length > 0 && blocks[blocks.length - 1]?.type === 'divider') {
    blocks.pop()
  }

  return blocks
}

/** Normaliza tags de estilo e ocasião sem duplicatas (case-insensitive) e com teto visual. */
export function normalizeLookTags(
  styleTags?: string[] | null,
  occasion?: string | null,
  maxTags = 4
): string[] {
  if (maxTags <= 0) return []

  const candidates = [...(styleTags || [])]
  if (occasion && occasion.trim().length > 0) {
    candidates.push(occasion)
  }

  const seen = new Set<string>()
  const result: string[] = []

  for (const raw of candidates) {
    const cleaned = raw.trim()
    if (!cleaned) continue
    const key = cleaned.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(cleaned)
    if (result.length >= maxTags) break
  }

  return result
}

export type ExtractedMiaOutfit<TPiece extends { id: string }> = z.infer<typeof outfitItemSchema> & {
  piece_ids: string[]
  pieces: TPiece[]
}

function stripMiaOutfitsTags(text: string): string {
  return text
    .replace(OUTFITS_BLOCK_REGEX, '')
    .replace(OUTFITS_DANGLING_REGEX, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Extrai e valida de 1 até `maxOutfits` looks estruturados da resposta da Mia, preservando a ordem das peças. */
export function extractMiaOutfitsFromResponse<TPiece extends { id: string }>(
  rawText: string,
  closetPieces: TPiece[],
  maxOutfits = 3
): { outfits: ExtractedMiaOutfit<TPiece>[] | null; cleanText: string } {
  if (!rawText.includes('[MIA_OUTFITS]')) {
    return { outfits: null, cleanText: rawText }
  }

  const piecesById = new Map<string, TPiece>()
  for (const piece of closetPieces) {
    piecesById.set(piece.id, piece)
  }

  const matches = Array.from(rawText.matchAll(OUTFITS_BLOCK_REGEX))
  if (matches.length === 0) {
    console.error('[mia-chat-format] Bloco [MIA_OUTFITS] truncado ou sem fechamento.')
    return { outfits: null, cleanText: stripMiaOutfitsTags(rawText) }
  }

  const validOutfits: ExtractedMiaOutfit<TPiece>[] = []

  for (const match of matches) {
    const parsed = parseAiJson(match[1], aiOutfitsSchema)
    if (!parsed.success) {
      console.error('[mia-chat-format] Falha ao validar bloco [MIA_OUTFITS].')
      continue
    }

    for (const outfit of parsed.data.outfits) {
      const seenPieceIds = new Set<string>()
      const resolvedPieces: TPiece[] = []
      const resolvedIds: string[] = []

      for (const rawId of outfit.piece_ids) {
        const id = rawId.trim()
        if (!id || seenPieceIds.has(id)) continue
        seenPieceIds.add(id)

        const foundPiece = piecesById.get(id)
        if (foundPiece) {
          resolvedPieces.push(foundPiece)
          resolvedIds.push(id)
        }
      }

      if (resolvedPieces.length === 0) {
        continue
      }

      validOutfits.push({
        ...outfit,
        piece_ids: resolvedIds,
        pieces: resolvedPieces,
      })
    }
  }

  const cleanText = stripMiaOutfitsTags(rawText)

  if (validOutfits.length === 0) {
    return { outfits: null, cleanText }
  }

  return {
    outfits: validOutfits.slice(0, Math.max(1, maxOutfits)),
    cleanText,
  }
}
