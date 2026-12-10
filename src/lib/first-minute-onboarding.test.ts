import { describe, expect, it } from 'vitest'
import { TRIAL_LIMITS } from '@/config/plan-limits'
import {
  buildDemoPieceInsertPayload,
  canInsertDemoPiece,
  DEMO_PIECE_PHOTO_URL,
  FIRST_MINUTE_DISMISSED_KEY,
  shouldShowFirstMinuteMagic,
} from './first-minute-onboarding'

describe('shouldShowFirstMinuteMagic', () => {
  const baseEligible = {
    loading: false,
    hasProfile: true,
    piecesCount: 0,
    onboardingOpen: false,
    tourOpen: false,
    hasPriorityModalOpen: false,
    dismissed: false,
  }

  it('retorna true quando closet está vazio, perfil carregado e nenhum bloqueio ativo', () => {
    expect(shouldShowFirstMinuteMagic(baseEligible)).toBe(true)
  })

  it('retorna false enquanto está carregando ou sem perfil', () => {
    expect(shouldShowFirstMinuteMagic({ ...baseEligible, loading: true })).toBe(false)
    expect(shouldShowFirstMinuteMagic({ ...baseEligible, hasProfile: false })).toBe(false)
  })

  it('retorna false quando o usuário já possui peças no closet', () => {
    expect(shouldShowFirstMinuteMagic({ ...baseEligible, piecesCount: 1 })).toBe(false)
    expect(shouldShowFirstMinuteMagic({ ...baseEligible, piecesCount: 5 })).toBe(false)
  })

  it('retorna false quando ClosetOnboarding, ClosetTour ou outro modal prioritário está aberto', () => {
    expect(shouldShowFirstMinuteMagic({ ...baseEligible, onboardingOpen: true })).toBe(false)
    expect(shouldShowFirstMinuteMagic({ ...baseEligible, tourOpen: true })).toBe(false)
    expect(shouldShowFirstMinuteMagic({ ...baseEligible, hasPriorityModalOpen: true })).toBe(false)
  })

  it('retorna false quando o convite já foi dispensado', () => {
    expect(shouldShowFirstMinuteMagic({ ...baseEligible, dismissed: true })).toBe(false)
  })
})

describe('canInsertDemoPiece', () => {
  it('permite inserir em trial ou free abaixo do limite', () => {
    expect(canInsertDemoPiece('trial', 0)).toEqual({ allowed: true })
    expect(canInsertDemoPiece('free', TRIAL_LIMITS.max_pieces - 1)).toEqual({ allowed: true })
  })

  it('bloqueia quando o plano expirou', () => {
    expect(canInsertDemoPiece('expired', 0)).toEqual({
      allowed: false,
      reason: 'expired',
    })
  })

  it('bloqueia plano não-Pro ao atingir o limite de peças do plano', () => {
    expect(canInsertDemoPiece('trial', TRIAL_LIMITS.max_pieces)).toEqual({
      allowed: false,
      reason: 'limit_reached',
    })
  })

  it('permite inserir no plano Pro independentemente da quantidade de peças', () => {
    expect(canInsertDemoPiece('pro', 0)).toEqual({ allowed: true })
    expect(canInsertDemoPiece('pro', 50)).toEqual({ allowed: true })
  })
})

describe('buildDemoPieceInsertPayload', () => {
  it('gera payload completo com imagem local estática, análise da Mia e marcação de demo', () => {
    const fixedDate = new Date('2026-12-09T19:00:00.000Z')
    const payload = buildDemoPieceInsertPayload('user-abc', fixedDate)

    expect(payload.user_id).toBe('user-abc')
    expect(payload.code).toBe(`DEMO-${fixedDate.getTime()}`)
    expect(payload.name).toContain('Peça Demo')
    expect(payload.category).toBe('Casaco / Jaqueta')
    expect(payload.photo_url).toBe(DEMO_PIECE_PHOTO_URL)
    expect(payload.photo_url?.startsWith('/')).toBe(true)
    expect(payload.color).toBeTruthy()
    expect(payload.fit).toBeTruthy()
    expect(payload.season).toBeTruthy()
    expect(payload.description).toContain('Mia')
    expect(payload.notes?.toLowerCase()).toContain('demonstração')
    expect(FIRST_MINUTE_DISMISSED_KEY).toBe('mia-first-minute-dismissed')
  })
})
