import React from 'react'

export type MiaLogoVariant =
  | '1a'              // Editorial Serif reta com ✦ no i (quadrada)
  | '1a-horizontal'   // Editorial Serif reta com ✦ no i (navbar)
  | '1a-favicon'      // Monograma M✦ (favicon)
  | '1b'              // Editorial Serif itálica com ✦ no i (quadrada)
  | '1b-horizontal'   // Editorial Serif itálica com ✦ no i (navbar)
  | '4a'              // Emblema Boutique: arco fino + ✦ no topo + Mia itálico
  | '4a-horizontal'   // Emblema Boutique: ícone arco à esquerda + Mia à direita (navbar)
  | '4b'              // Emblema Boutique: arco reforçado para ícone de app
  | '4b-favicon'      // Emblema Boutique: arco reforçado + monograma M itálico (favicon)
  | '5'               // Fusão 1 + 4: arco contínuo + Mia serifada reta com ✦ no i

export const MIA_BRAND_DEFAULTS = {
  navbar: '4a-horizontal' as MiaLogoVariant,
  auth: '4a-horizontal' as MiaLogoVariant,
  footer: '4a-horizontal' as MiaLogoVariant,
  emblem: '5' as MiaLogoVariant,
  appIcon: '4b' as MiaLogoVariant,
  favicon: '4b-favicon' as MiaLogoVariant,
}

export interface MiaLogoProps extends React.SVGProps<SVGSVGElement> {
  variant?: MiaLogoVariant
  /** 'auto' segue html.mode-dark via variáveis --ec-*; 'claire' ou 'dark' fixa a paleta */
  theme?: 'auto' | 'claire' | 'dark'
  /** Renderiza o fundo sólido (#FAF8F5 ou #080808). Deixe false para transparência real */
  withBackground?: boolean
  /** Raio de borda quando withBackground=true */
  bgRadius?: number
}

const PALETTE = {
  auto: {
    bg: 'var(--ec-bg-primary, #FAF8F5)',
    text: 'var(--ec-text-primary, #1A1A1A)',
    accent: 'var(--ec-accent, #C17F5A)',
  },
  claire: {
    bg: '#FAF8F5',
    text: '#1A1A1A',
    accent: '#C17F5A',
  },
  dark: {
    bg: '#080808',
    text: '#F0EDE8',
    accent: '#B8974A',
  },
} as const

const SERIF_FONT = "var(--font-cormorant, 'Cormorant Garamond'), Georgia, serif"

function Star({
  cx,
  cy,
  rx,
  ry,
  fill,
}: {
  cx: number
  cy: number
  rx: number
  ry: number
  fill: string
}) {
  return (
    <path
      d={`M 0 ${-ry} Q 0 0 ${rx} 0 Q 0 0 0 ${ry} Q 0 0 ${-rx} 0 Q 0 0 0 ${-ry} Z`}
      transform={`translate(${cx},${cy})`}
      fill={fill}
    />
  )
}

export function MiaLogo({
  variant = MIA_BRAND_DEFAULTS.navbar,
  theme = 'auto',
  withBackground = false,
  bgRadius = 0,
  className,
  ...svgProps
}: MiaLogoProps) {
  const { bg, text, accent } = PALETTE[theme]

  switch (variant) {
    case '1a':
      return (
        <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="200" height="200" rx={bgRadius} fill={bg} />}
          <text x="100" y="122" textAnchor="middle" fill={text} fontFamily={SERIF_FONT} fontSize="70" fontWeight="400" letterSpacing="-0.01em">
            {'M\u0131a'}
          </text>
          <Star cx={116} cy={80} fill={accent} rx={7} ry={9.5} />
        </svg>
      )

    case '1a-horizontal':
      return (
        <svg viewBox="0 0 150 64" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="150" height="64" rx={bgRadius} fill={bg} />}
          <text x="75" y="47" textAnchor="middle" fill={text} fontFamily={SERIF_FONT} fontSize="48" fontWeight="400" letterSpacing="-0.01em">
            {'M\u0131a'}
          </text>
          <Star cx={86} cy={18.5} fill={accent} rx={5} ry={6.8} />
        </svg>
      )

    case '1a-favicon':
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="100" height="100" rx={bgRadius} fill={bg} />}
          <text x="45" y="72" textAnchor="middle" fill={text} fontFamily={SERIF_FONT} fontSize="66" fontWeight="400">
            M
          </text>
          <Star cx={79} cy={27} fill={accent} rx={9.5} ry={12.5} />
        </svg>
      )

    case '1b':
      return (
        <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="200" height="200" rx={bgRadius} fill={bg} />}
          <text x="98" y="122" textAnchor="middle" fill={text} fontFamily={SERIF_FONT} fontSize="70" fontWeight="400" fontStyle="italic">
            {'M\u0131a'}
          </text>
          <Star cx={117.5} cy={80} fill={accent} rx={7} ry={9.5} />
        </svg>
      )

    case '1b-horizontal':
      return (
        <svg viewBox="0 0 150 64" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="150" height="64" rx={bgRadius} fill={bg} />}
          <text x="73" y="47" textAnchor="middle" fill={text} fontFamily={SERIF_FONT} fontSize="48" fontWeight="400" fontStyle="italic">
            {'M\u0131a'}
          </text>
          <Star cx={87} cy={18.5} fill={accent} rx={5} ry={6.8} />
        </svg>
      )

    case '4a':
      return (
        <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="200" height="200" rx={bgRadius} fill={bg} />}
          <path d="M 85 31.8 A 62 62 0 0 0 38 92 L 38 168 L 162 168 L 162 92 A 62 62 0 0 0 115 31.8" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="miter" />
          <Star cx={100} cy={30} fill={accent} rx={8} ry={11} />
          <text x="98" y="120" textAnchor="middle" fill={text} fontFamily={SERIF_FONT} fontSize="54" fontWeight="400" fontStyle="italic">
            Mia
          </text>
        </svg>
      )

    case '4a-horizontal':
      return (
        <svg viewBox="0 0 176 64" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="176" height="64" rx={bgRadius} fill={bg} />}
          <path d="M 19.2 12.3 A 18 18 0 0 0 8 29 L 8 52 L 44 52 L 44 29 A 18 18 0 0 0 32.8 12.3" stroke={accent} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="miter" />
          <Star cx={26} cy={11} fill={accent} rx={4} ry={5.5} />
          <text x="58" y="48" textAnchor="start" fill={text} fontFamily={SERIF_FONT} fontSize="44" fontWeight="400" fontStyle="italic">
            Mia
          </text>
        </svg>
      )

    case '4b':
      return (
        <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="200" height="200" rx={bgRadius} fill={bg} />}
          <path d="M 79.6 22.9 A 74 74 0 0 0 26 94 L 26 180 L 174 180 L 174 94 A 74 74 0 0 0 120.4 22.9" stroke={accent} strokeWidth="6.5" strokeLinecap="butt" strokeLinejoin="miter" />
          <Star cx={100} cy={20} fill={accent} rx={11} ry={14.5} />
          <text x="98" y="124" textAnchor="middle" fill={text} fontFamily={SERIF_FONT} fontSize="58" fontWeight="400" fontStyle="italic">
            Mia
          </text>
        </svg>
      )

    case '4b-favicon':
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="100" height="100" rx={bgRadius} fill={bg} />}
          <path d="M 39.8 11.5 A 37 37 0 0 0 13 47 L 13 90 L 87 90 L 87 47 A 37 37 0 0 0 60.2 11.5" stroke={accent} strokeWidth="3.5" strokeLinecap="butt" strokeLinejoin="miter" />
          <Star cx={50} cy={10} fill={accent} rx={6} ry={8} />
          <text x="48" y="69" textAnchor="middle" fill={text} fontFamily={SERIF_FONT} fontSize="50" fontWeight="400" fontStyle="italic">
            M
          </text>
        </svg>
      )

    case '5':
    default:
      return (
        <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mia" className={className} {...svgProps}>
          {withBackground && <rect width="200" height="200" rx={bgRadius} fill={bg} />}
          <path d="M 36 92 A 64 64 0 0 1 164 92 L 164 168 L 36 168 Z" stroke={accent} strokeWidth="2.8" strokeLinejoin="miter" />
          <text x="100" y="122" textAnchor="middle" fill={text} fontFamily={SERIF_FONT} fontSize="62" fontWeight="400" letterSpacing="-0.01em">
            {'M\u0131a'}
          </text>
          <Star cx={114.5} cy={84} fill={accent} rx={6.5} ry={9} />
        </svg>
      )
  }
}

export default MiaLogo
