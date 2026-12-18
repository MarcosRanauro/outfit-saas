import { z } from 'zod'

const anchorPieceSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  category: z.string().optional(),
  color: z.string().nullable().optional(),
  brand: z.string().nullable().optional(),
  photo_url: z.string().nullable().optional(),
})

export const MAX_MESSAGE_CHARS = 2000
const MAX_HISTORY_MESSAGES = 20
const MAX_HISTORY_CHARS = 4000

const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  // histórico longo não é rejeitado (quebraria conversas antigas): é aparado
  content: z.string().transform((c) => c.slice(0, MAX_HISTORY_CHARS)),
})

/** Mantém só as últimas mensagens e garante que comece pelo usuário (alternância exigida pela API). */
const chatHistorySchema = z
  .array(chatMessageSchema)
  .optional()
  .default([])
  .transform((h) => {
    const recent = h.slice(-MAX_HISTORY_MESSAGES)
    const firstUser = recent.findIndex((m) => m.role === 'user')
    return firstUser === -1 ? [] : recent.slice(firstUser)
  })

export const outfitGenerateBodySchema = z.object({
  period: z.string().optional(),
  occasion: z.string().optional(),
  temp: z.coerce.number().optional(),
  weatherDesc: z.string().optional(),
  eventDate: z.string().nullable().optional(),
  eventPeriod: z.string().nullable().optional(),
  previousOutfits: z.array(z.array(z.string())).optional(),
  usedPieceIds: z.array(z.string()).optional(),
  anchorPiece: anchorPieceSchema.nullable().optional(),
})

export const wishlistGenerateBodySchema = z.object({}).strict()

export const miaChatBodySchema = z
  .object({
    message: z.string().min(1).max(MAX_MESSAGE_CHARS),
    history: chatHistorySchema,
    weather: z
      .object({
        temp: z.number(),
        desc: z.string(),
        icon: z.string().optional(),
        city: z.string().max(120).nullable().optional(),
        humidity: z.number().optional(),
        wind: z.number().optional(),
      })
      .nullable()
      .optional(),
    weatherContext: z.string().nullable().optional(),
    occasion: z.string().trim().max(80).nullable().optional(),
    anchorPiece: anchorPieceSchema.nullable().optional(),
    anchorPieces: z.array(anchorPieceSchema).max(2).nullable().optional(),
  })
  .transform((data) => ({
    ...data,
    anchorPieces:
      data.anchorPieces !== undefined && data.anchorPieces !== null
        ? data.anchorPieces
        : data.anchorPiece
          ? [data.anchorPiece]
          : data.anchorPieces,
  }))

export const miaExtractDateBodySchema = z.object({
  message: z.string().min(1).max(MAX_MESSAGE_CHARS),
  history: chatHistorySchema,
})

export const piecesAnalyzeBodySchema = z.object({
  imageBase64: z.string().min(1),
  mimeType: z.string().optional(),
})

export const piecesDescribeBodySchema = z.object({
  photo_urls: z.array(z.string().min(1)).min(1),
  name: z.string().optional(),
  category: z.string().optional(),
})

export const tryonBodySchema = z.object({
  modelImage: z.string().min(1),
  garmentImage: z.string().min(1),
  category: z.string().optional(),
})

export const moderateBodySchema = z.object({
  photo_base64: z.string().min(1),
})

export const deleteAccountBodySchema = z.object({
  confirm: z.literal('APAGAR'),
})

export const stripeCheckoutBodySchema = z
  .object({
    package_id: z.enum(['addon_10', 'addon_25', 'addon_50', 'addon_100']).optional(),
  })
  .strict()

export const uploadKindSchema = z.enum(['piece', 'piece-input', 'avatar'])

const piecePhotoItemSchema = z.union([
  z.string().trim().min(1),
  z.object({
    url: z.string().trim().min(1),
    isCover: z.boolean().optional(),
    isStudio: z.boolean().optional(),
  }),
])

const optionalTrimmedText = z
  .string()
  .nullable()
  .optional()
  .transform((v) => {
    const trimmed = v?.trim()
    return trimmed ? trimmed : null
  })

export const piecesCreateBodySchema = z.object({
  name: z.string().trim().min(1),
  category: z.string().trim().min(1),
  color: optionalTrimmedText,
  color_secondary: optionalTrimmedText,
  brand: optionalTrimmedText,
  photo_url: optionalTrimmedText,
  fit: optionalTrimmedText,
  style_type: optionalTrimmedText,
  season: optionalTrimmedText,
  description: optionalTrimmedText,
  notes: optionalTrimmedText,
  photos: z.array(piecePhotoItemSchema).optional(),
})
