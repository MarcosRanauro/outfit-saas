'use client'

import { MiaLogo, MIA_BRAND_DEFAULTS } from '@/components/ui/MiaLogo'

export default function OfflinePage() {
  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--ec-bg-primary, #080808)',
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      textAlign: 'center' as const,
      fontFamily: "var(--font-inter), 'Inter', sans-serif",
    }}>
      <div style={{ marginBottom: '24px' }}>
        <MiaLogo variant={MIA_BRAND_DEFAULTS.emblem} theme="auto" width={96} height={96} />
      </div>
      <h1 style={{
        fontFamily: "var(--font-cormorant, 'Cormorant Garamond'), Georgia, serif",
        fontSize: '30px',
        fontWeight: 400,
        color: 'var(--ec-text-primary, #F0EDE8)',
        marginBottom: '12px',
        letterSpacing: 'normal',
      }}>Sem conexão</h1>
      <p style={{
        fontSize: '15px',
        color: 'var(--ec-text-secondary, rgba(255,255,255,0.6))',
        maxWidth: '280px',
        lineHeight: 1.6,
        marginBottom: '32px',
      }}>
        Verifique sua conexão com a internet e tente novamente.
      </p>
      <button
        onClick={() => window.location.reload()}
        style={{
          background: 'var(--ec-accent-faint, rgba(184,151,74,0.1))',
          border: '1px solid var(--ec-accent-border, rgba(184,151,74,0.4))',
          borderRadius: '8px',
          padding: '12px 24px',
          fontSize: '14px',
          color: 'var(--ec-accent, #B8974A)',
          cursor: 'pointer',
          fontFamily: "var(--font-inter), 'Inter', sans-serif",
        }}
      >
        Tentar novamente
      </button>
    </div>
  )
}
