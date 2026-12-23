import { describe, expect, it } from 'vitest'

import { allowedLinks, linkCodeOf, linkFacts, linkLine, payUrl, stripLinkMarkers } from './ai-payment-link'

const stored = [
  { id: 'plink_A', label: 'fitness 3 aylık', amountKurus: 950_000, maxInstallments: 3, active: true },
  { id: 'plink_B', label: 'Ek paket', amountKurus: 800_000, maxInstallments: 3, active: true },
  { id: 'plink_C', label: 'eski', amountKurus: 100_000, maxInstallments: 1, active: false },
]

describe('allowedLinks', () => {
  it('nothing allowed → nothing (the old hand-over rule stays)', () => {
    expect(allowedLinks(undefined, stored)).toEqual([])
    expect(allowedLinks([], stored)).toEqual([])
    expect(linkFacts([])).toBe('')
  })
  it('only allowed AND active links, in the owner order, coded L1…', () => {
    const l = allowedLinks(['plink_C', 'plink_A', 'plink_missing'], stored)
    expect(l).toEqual([{ code: 'L1', id: 'plink_A', label: 'fitness 3 aylık', amountKurus: 950_000, maxInstallments: 3 }])
  })
  it('a link the owner did not tick is never offered', () => {
    const l = allowedLinks(['plink_A'], stored)
    expect(l.map((x) => x.id)).not.toContain('plink_B')
    expect(linkFacts(l)).toContain('L1: fitness 3 aylık — 9.500 TL (kredi kartına 3 taksite kadar)')
    expect(linkFacts(l)).not.toContain('Ek paket')
  })
})

describe('link marker', () => {
  it('reads the code in either bracket form', () => {
    expect(linkCodeOf('Linkiniz aşağıda 🌸\n[[LINK:L1]]')).toBe('L1')
    expect(linkCodeOf('x [LINK: l2]')).toBe('L2')
    expect(linkCodeOf('link yok')).toBeNull()
    expect(linkCodeOf('[[LINK:https://evil.example]]')).toBeNull()
  })
  it('the customer never sees the marker', () => {
    expect(stripLinkMarkers('Linkiniz aşağıda 🌸\n\n[[LINK:L1]]')).toBe('Linkiniz aşağıda 🌸')
    expect(stripLinkMarkers('a [[LINK:https://evil.example]] b')).toBe('a  b')
  })
  it('builds the same URL the settings screen copies', () => {
    expect(payUrl('https://panel.x.com/', 'retro', 'plink_A')).toBe('https://panel.x.com/pay/plink_A?s=retro')
    expect(linkLine(allowedLinks(['plink_A'], stored)[0]!, 'U')).toBe('💳 fitness 3 aylık · 9.500 TL\nU')
  })
})
