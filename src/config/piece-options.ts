export const CATEGORY_GROUPS = {
  'Todos': [] as string[],
  'Roupas': [
    'Camiseta / Blusa', 'Camisa', 'Moletom',
    'Calça', 'Short / Bermuda', 'Saia', 'Vestido',
    'Macacão', 'Casaco / Jaqueta',
  ],
  'Calçados': [
    'Tênis', 'Sapato / Oxford', 'Bota', 'Sandália / Chinelo',
  ],
  'Acessórios': [
    'Acessório', 'Relógio', 'Bolsa', 'Chapéu / Boné',
  ],
}

export type GroupKey = keyof typeof CATEGORY_GROUPS

export const PIECE_CATEGORIES = [
  'Camiseta / Blusa',
  'Camisa',
  'Moletom',
  'Calça',
  'Short / Bermuda',
  'Saia',
  'Vestido',
  'Macacão',
  'Tênis',
  'Sapato / Oxford',
  'Bota',
  'Sandália / Chinelo',
  'Casaco / Jaqueta',
  'Acessório',
  'Relógio',
  'Bolsa',
  'Chapéu / Boné',
] as const

export const FIT_OPTIONS = ['Oversized', 'Regular', 'Slim', 'Cropped', 'A-line'] as const

export const SEASON_OPTIONS = ['Todas', 'Verão', 'Inverno', 'Meia estação'] as const

export const STYLE_TYPE_OPTIONS = [
  'Casual',
  'Elegante',
  'Social',
  'Esportivo',
  'Streetwear',
  'Boho',
  'Clássico',
  'Minimalista',
] as const

export function isAllowedOption<T extends readonly string[]>(
  value: unknown,
  options: T
): value is T[number] {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
}
