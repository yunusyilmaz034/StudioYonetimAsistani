import { describe, expect, it } from 'vitest'

import { groupBundleParts, SAME_SALE_MS } from './bundle-groups'

type E = { id: string; product: string; at: number }
const group = (es: E[]) =>
  groupBundleParts(es, (e) => e.product, (e) => e.at).map((g) => g.map((e) => e.id).sort())

const NOV = Date.parse('2026-11-11T08:25:59Z')
const DEC = Date.parse('2026-12-11T08:31:55Z')

describe('groupBundleParts', () => {
  it('keeps the parts of one sale together', () => {
    expect(group([
      { id: 'p', product: 'hibrit', at: NOV },
      { id: 'f', product: 'hibrit', at: NOV + 150 },
    ])).toEqual([['f', 'p']])
  })

  it('a renewal of the same hybrid is its own card, not a part of the old one (Dilek Aksöz)', () => {
    const g = group([
      { id: 'novP', product: 'hibrit', at: NOV },
      { id: 'novF', product: 'hibrit', at: NOV + 100 },
      { id: 'decP', product: 'hibrit', at: DEC },
      { id: 'decF', product: 'hibrit', at: DEC + 100 },
    ])
    expect(g).toHaveLength(2)
    expect(g).toContainEqual(['novF', 'novP'])
    expect(g).toContainEqual(['decF', 'decP'])
  })

  it('the boundary: exactly SAME_SALE_MS apart is one sale, one ms more is two', () => {
    expect(group([{ id: 'a', product: 'h', at: 0 }, { id: 'b', product: 'h', at: SAME_SALE_MS }])).toHaveLength(1)
    expect(group([{ id: 'a', product: 'h', at: 0 }, { id: 'b', product: 'h', at: SAME_SALE_MS + 1 }])).toHaveLength(2)
  })

  it('different products never share a card', () => {
    expect(group([{ id: 'a', product: 'h1', at: NOV }, { id: 'b', product: 'h2', at: NOV }])).toHaveLength(2)
  })
})
