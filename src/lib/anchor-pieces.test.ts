import { describe, expect, it } from 'vitest'
import {
  ANCHOR_PIECES_STORAGE_KEY,
  LEGACY_ANCHOR_PIECE_STORAGE_KEY,
  applyAnchorEnsure,
  applyAnchorToggle,
  clearAnchorPiecesInStorage,
  ensureAnchorPieceInStorage,
  isSameAnchorCategory,
  readAnchorPieces,
  removeAnchorPieceFromStorage,
  toggleAnchorPieceInStorage,
  writeAnchorPieces,
  type AnchorPiece,
} from '@/lib/anchor-pieces'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
  }
}

const SHIRT: AnchorPiece = {
  id: 'p1',
  name: 'Camiseta Branca',
  category: 'Camiseta / Blusa',
  color: 'Branco',
  brand: 'Hering',
  photo_url: 'https://example.com/p1.jpg',
}

const SNEAKER: AnchorPiece = {
  id: 'p2',
  name: 'Tênis Branco',
  category: 'Tênis',
  color: 'Branco',
  brand: 'Veja',
  photo_url: 'https://example.com/p2.jpg',
}

const OXFORD: AnchorPiece = {
  id: 'p3',
  name: 'Sapato Oxford Preto',
  category: 'Sapato / Oxford',
  color: 'Preto',
  brand: 'Democrata',
  photo_url: 'https://example.com/p3.jpg',
}

const PANTS: AnchorPiece = {
  id: 'p4',
  name: 'Calça Chino Bege',
  category: 'Calça',
  color: 'Bege',
  brand: 'Zara',
  photo_url: 'https://example.com/p4.jpg',
}

const SHORTS: AnchorPiece = {
  id: 'p5',
  name: 'Bermuda Linho',
  category: 'Short / Bermuda',
  color: 'Areia',
  brand: 'Reserva',
  photo_url: 'https://example.com/p5.jpg',
}

describe('anchor-pieces helper', () => {
  it('adiciona até 2 peças de categorias diferentes e remove ao clicar novamente', () => {
    const first = applyAnchorToggle([], SHIRT)
    expect(first.action).toBe('added')
    expect(first.pieces).toHaveLength(1)
    expect(first.pieces[0].id).toBe('p1')

    const second = applyAnchorToggle(first.pieces, SNEAKER)
    expect(second.action).toBe('added')
    expect(second.pieces).toHaveLength(2)
    expect(second.pieces.map((p) => p.id)).toEqual(['p1', 'p2'])

    const removed = applyAnchorToggle(second.pieces, SHIRT)
    expect(removed.action).toBe('removed')
    expect(removed.pieces.map((p) => p.id)).toEqual(['p2'])
  })

  it('substitui automaticamente peça anterior da mesma categoria ou grupo (calçados/calças)', () => {
    expect(isSameAnchorCategory('Tênis', 'Sapato / Oxford')).toBe(true)
    expect(isSameAnchorCategory('Calça', 'Short / Bermuda')).toBe(true)
    expect(isSameAnchorCategory('Camiseta / Blusa', 'Casaco / Jaqueta')).toBe(false)

    const replacedShoe = applyAnchorToggle([SNEAKER], OXFORD)
    expect(replacedShoe.action).toBe('replaced')
    expect(replacedShoe.replacedPiece?.id).toBe('p2')
    expect(replacedShoe.pieces.map((p) => p.id)).toEqual(['p3'])

    const replacedBottom = applyAnchorToggle([PANTS], SHORTS)
    expect(replacedBottom.action).toBe('replaced')
    expect(replacedBottom.replacedPiece?.id).toBe('p4')
    expect(replacedBottom.pieces.map((p) => p.id)).toEqual(['p5'])
  })

  it('impede adicionar uma 3ª peça de categoria diferente e retorna limit_reached', () => {
    const result = applyAnchorToggle([SHIRT, SNEAKER], PANTS)
    expect(result.action).toBe('limit_reached')
    expect(result.pieces.map((p) => p.id)).toEqual(['p1', 'p2'])
  })

  it('migra automaticamente a chave legada anchor_piece para anchor_pieces no sessionStorage', () => {
    const storage = createMemoryStorage()
    storage.setItem(LEGACY_ANCHOR_PIECE_STORAGE_KEY, JSON.stringify(SHIRT))

    const loaded = readAnchorPieces(storage)
    expect(loaded).toHaveLength(1)
    expect(loaded[0]).toEqual(SHIRT)
    expect(storage.getItem(LEGACY_ANCHOR_PIECE_STORAGE_KEY)).toBeNull()
    expect(JSON.parse(storage.getItem(ANCHOR_PIECES_STORAGE_KEY)!)).toEqual([SHIRT])
  })

  it('resiste a JSON corrompido no sessionStorage sem lançar erro', () => {
    const storage = createMemoryStorage()
    storage.setItem(ANCHOR_PIECES_STORAGE_KEY, '{invalid-json')
    storage.setItem(LEGACY_ANCHOR_PIECE_STORAGE_KEY, '{also-invalid')

    expect(readAnchorPieces(storage)).toEqual([])
    expect(storage.getItem(ANCHOR_PIECES_STORAGE_KEY)).toBeNull()
  })

  it('persiste toggle, remoção individual e limpeza total no storage', () => {
    const storage = createMemoryStorage()

    const r1 = toggleAnchorPieceInStorage(SHIRT, storage)
    expect(r1.action).toBe('added')
    const r2 = toggleAnchorPieceInStorage(SNEAKER, storage)
    expect(r2.action).toBe('added')
    const r3 = toggleAnchorPieceInStorage(PANTS, storage)
    expect(r3.action).toBe('limit_reached')
    expect(readAnchorPieces(storage).map((p) => p.id)).toEqual(['p1', 'p2'])

    const afterRemove = removeAnchorPieceFromStorage('p1', storage)
    expect(afterRemove.map((p) => p.id)).toEqual(['p2'])

    const afterClear = clearAnchorPiecesInStorage(storage)
    expect(afterClear).toEqual([])
    expect(storage.getItem(ANCHOR_PIECES_STORAGE_KEY)).toBeNull()
  })

  it('garante inclusão da peça clicada via ensureAnchorPiece (mantendo no máximo 2)', () => {
    expect(applyAnchorEnsure([], SHIRT).map((p) => p.id)).toEqual(['p1'])
    expect(applyAnchorEnsure([SHIRT], SNEAKER).map((p) => p.id)).toEqual(['p1', 'p2'])
    expect(applyAnchorEnsure([SHIRT, SNEAKER], PANTS).map((p) => p.id)).toEqual(['p2', 'p4'])

    const storage = createMemoryStorage()
    writeAnchorPieces([SHIRT, SNEAKER], storage)
    const ensured = ensureAnchorPieceInStorage(PANTS, storage)
    expect(ensured.map((p) => p.id)).toEqual(['p2', 'p4'])
  })
})
