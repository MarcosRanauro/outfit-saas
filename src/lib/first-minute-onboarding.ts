import { TRIAL_LIMITS } from '@/config/plan-limits'
import type { UserPlanStatus } from '@/hooks/useClosetData'
import type { Database } from '@/types/database'

export const FIRST_MINUTE_DISMISSED_KEY = 'mia-first-minute-dismissed'
export const DEMO_PIECE_PHOTO_URL = '/images/demo-piece-blazer.png'

export type PieceInsert = Database['public']['Tables']['pieces']['Insert']

export interface FirstMinuteEligibilityInput {
  loading: boolean
  hasProfile: boolean
  piecesCount: number
  onboardingOpen: boolean
  tourOpen: boolean
  hasPriorityModalOpen: boolean
  dismissed: boolean
}

/**
 * Determina se o convite "First-Minute Magic" deve ser exibido no closet vazio,
 * garantindo que nunca se sobreponha ao onboarding corporal, tour guiado ou modais prioritários.
 */
export function shouldShowFirstMinuteMagic(input: FirstMinuteEligibilityInput): boolean {
  if (input.loading) return false
  if (!input.hasProfile) return false
  if (input.piecesCount > 0) return false
  if (input.onboardingOpen) return false
  if (input.tourOpen) return false
  if (input.hasPriorityModalOpen) return false
  if (input.dismissed) return false
  return true
}

export interface DemoPieceLimitResult {
  allowed: boolean
  reason?: 'expired' | 'limit_reached'
}

/**
 * Verifica se o usuário pode inserir a peça de demonstração respeitando o plano e o limite de peças.
 */
export function canInsertDemoPiece(
  userPlan: UserPlanStatus,
  piecesCount: number,
): DemoPieceLimitResult {
  if (userPlan === 'expired') {
    return { allowed: false, reason: 'expired' }
  }
  if (userPlan !== 'pro' && piecesCount >= TRIAL_LIMITS.max_pieces) {
    return { allowed: false, reason: 'limit_reached' }
  }
  return { allowed: true }
}

/**
 * Monta o payload da peça de demonstração com análise da Mia pré-preenchida e imagem estática local,
 * sem acionar APIs externas pagas ou descontar créditos de estúdio.
 */
export function buildDemoPieceInsertPayload(userId: string, now: Date = new Date()): PieceInsert {
  return {
    user_id: userId,
    code: `DEMO-${now.getTime()}`,
    name: 'Blazer Alfaiataria Linho (Peça Demo)',
    category: 'Casaco / Jaqueta',
    brand: 'Mia Studio Demo',
    color: 'Bege',
    color_secondary: 'Areia',
    fit: 'Regular',
    season: 'Todas',
    style_type: 'Elegante',
    photo_url: DEMO_PIECE_PHOTO_URL,
    description:
      'Blazer estruturado de alfaiataria em linho bege com lapela clássica e abotoamento duplo. A Mia identificou paleta neutra quente de alta versatilidade, ideal para elevar composições casuais com jeans ou looks sociais em qualquer estação.',
    notes:
      'Peça de demonstração criada no onboarding rápido. Você pode editá-la ou excluí-la quando quiser no detalhe da peça.',
  }
}
