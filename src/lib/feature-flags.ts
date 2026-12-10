/**
 * Virtual Try-On (FASHN `tryon-v1.6`) pausado antes do lançamento: sem UI, sem tabela
 * `tryon_predictions` em produção (migration 0001) e sem limite de uso por plano.
 * Para retomar: aplicar a migration, regenerar os tipos, criar a tela, adicionar
 * o limite em `plan-limits.ts` e mudar a flag para `true`.
 */
export const TRYON_ENABLED = false

/**
 * Foto com modelo (IA) (FASHN `product-to-model` via `/api/pieces/studio`) pausada na UI
 * para priorizar o Manequim Fantasma (Photoroom).
 * Para reativar: mudar a flag para `true`.
 */
export const MODEL_PHOTO_ENABLED = false
