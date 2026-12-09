'use client'

import { PLAN_LIMITS, getUsageClass, getUsagePercent } from '@/config/plan-limits'
import { PRECO_PRO_MENSAL } from '@/lib/pricing'
import type { ProfileData } from '@/hooks/useProfileData'

const USAGE_ITEMS = [
  { label: 'Análises de peças', column: 'usage_pieces_analyzed' as const, limitKey: 'pieces_analyze' as const },
  { label: 'Outfits gerados', column: 'usage_outfit_generations' as const, limitKey: 'outfit_generate' as const },
  { label: 'Chat com a Mia', column: 'usage_mia_generations' as const, limitKey: 'mia_chat' as const },
  { label: 'Fotos de estúdio', column: 'usage_studio_generations' as const, limitKey: 'studio_generate' as const },
]

interface ProfilePlanCardProps {
  profile: ProfileData | null
  isPro: boolean
  isUnlimited: boolean
  planKey: 'pro' | 'free'
  trialDaysLeft: number
  piecesCount: number
  piecesUnlimited: boolean
  piecesLimit: number
  piecesPct: number
  piecesFillClass: string
  extraCredits: number
  isLowExtraCredits: boolean
  upgradeLoading: boolean
  manageLoading: boolean
  onUpgrade: () => void
  onManageSubscription: () => void
  onOpenStudioCredits: () => void
}

export default function ProfilePlanCard({
  profile,
  isPro,
  isUnlimited,
  planKey,
  trialDaysLeft,
  piecesCount,
  piecesUnlimited,
  piecesLimit,
  piecesPct,
  piecesFillClass,
  extraCredits,
  isLowExtraCredits,
  upgradeLoading,
  manageLoading,
  onUpgrade,
  onManageSubscription,
  onOpenStudioCredits,
}: ProfilePlanCardProps) {
  return (
    <section className="perfil-section">
      <span className="perfil-section-label">Plano</span>
      <div className="perfil-plan-card">
        <div className="perfil-plan-top">
          <div>
            <div className="perfil-plan-name">
              {isPro ? 'Plano Pro' : trialDaysLeft > 0 ? 'Período de teste' : 'Plano Free'}
            </div>
            <div className="perfil-plan-sub">
              {isPro
                ? 'Acesso ilimitado'
                : trialDaysLeft > 0
                  ? `${trialDaysLeft} dia${trialDaysLeft !== 1 ? 's' : ''} restante${trialDaysLeft !== 1 ? 's' : ''} — acesso completo`
                  : trialDaysLeft === 0 && profile?.trial_ends_at
                    ? 'Período de teste encerrado'
                    : 'Limites mensais de uso'}
            </div>
          </div>
          <span className={`perfil-plan-badge ${!isPro && !trialDaysLeft ? 'perfil-plan-badge--free' : ''}`}>
            {isPro ? 'PRO' : trialDaysLeft > 0 ? 'TRIAL' : 'FREE'}
          </span>
        </div>

        <div className="perfil-usage">
          <div className="perfil-usage-row">
            <div className="perfil-usage-meta">
              <span className="perfil-usage-name">Peças cadastradas</span>
              <div className="perfil-usage-right">
                {!piecesUnlimited && piecesFillClass && (
                  <span className="perfil-usage-alert">
                    {piecesFillClass === 'limit' ? 'Limite atingido' : 'Quase no limite'}
                  </span>
                )}
                <span className={`perfil-usage-count ${piecesFillClass ? 'perfil-usage-count--alert' : ''}`}>
                  {piecesUnlimited
                    ? `${piecesCount} ${piecesCount === 1 ? 'peça' : 'peças'} (Ilimitado)`
                    : `${piecesCount} / ${piecesLimit} peças`}
                </span>
              </div>
            </div>
            <div className="perfil-usage-bar">
              <div
                className={`perfil-usage-fill ${piecesFillClass}`}
                style={{ width: `${piecesPct}%` }}
              />
            </div>
          </div>

          {USAGE_ITEMS.map(item => {
            const used = profile?.[item.column] ?? 0
            const limit = isUnlimited ? 999 : PLAN_LIMITS[planKey][item.limitKey]
            const pct = getUsagePercent(used, limit)
            const fillClass = getUsageClass(used, limit)

            return (
              <div key={item.column} className="perfil-usage-row">
                <div className="perfil-usage-meta">
                  <span className="perfil-usage-name">{item.label}</span>
                  <span className="perfil-usage-count">
                    {limit >= 999 ? used : `${used} / ${limit}`}
                  </span>
                </div>
                <div className="perfil-usage-bar">
                  <div
                    className={`perfil-usage-fill ${fillClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {item.column === 'usage_studio_generations' && (
                  <div className="perfil-extra-credits">
                    <div className="perfil-extra-credits-info">
                      <div className="perfil-extra-credits-top">
                        <span className="perfil-extra-credits-label">Créditos extras (Manequim)</span>
                        <span className="perfil-extra-credits-value">
                          {extraCredits} {extraCredits === 1 ? 'crédito' : 'créditos'}
                        </span>
                      </div>
                      <span className="perfil-extra-credits-note">
                        Créditos avulsos não expiram
                      </span>
                    </div>
                    {isLowExtraCredits && (
                      <button
                        type="button"
                        className="perfil-extra-credits-cta"
                        onClick={onOpenStudioCredits}
                      >
                        Comprar pacotes
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {isPro ? (
          <button
            type="button"
            className="perfil-manage-btn"
            onClick={onManageSubscription}
            disabled={manageLoading}
          >
            {manageLoading ? 'Abrindo...' : 'Gerenciar assinatura'}
          </button>
        ) : (
          <button
            type="button"
            className="perfil-upgrade-btn"
            onClick={onUpgrade}
            disabled={upgradeLoading}
          >
            {upgradeLoading ? 'Redirecionando...' : `Assinar Pro — ${PRECO_PRO_MENSAL}`}
          </button>
        )}
      </div>
    </section>
  )
}
