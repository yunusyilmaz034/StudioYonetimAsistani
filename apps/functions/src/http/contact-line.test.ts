import { describe, expect, it } from 'vitest'

import { contactLineOf, withContactLine, withoutContactLine } from './contact-line'

const AI = { contactLine: '📞 İletişim: 0533 000 00 00' }

describe('contactLineOf', () => {
  it('returns the trimmed line when set', () => {
    expect(contactLineOf({ contactLine: '  📞 İletişim: 0533 000 00 00 ' })).toBe('📞 İletişim: 0533 000 00 00')
  })
  it.each([undefined, {}, { contactLine: '' }, { contactLine: '   ' }])('is null when unset (%j)', (ai) => {
    expect(contactLineOf(ai)).toBeNull()
  })
})

describe('withContactLine', () => {
  it('appends the line after a blank line', () => {
    expect(withContactLine('Merhaba 🌸\n', AI)).toBe('Merhaba 🌸\n\n📞 İletişim: 0533 000 00 00')
  })
  it('does not append twice', () => {
    const once = withContactLine('Merhaba', AI)
    expect(withContactLine(once, AI)).toBe(once)
  })
  it('leaves the text alone when unset', () => {
    expect(withContactLine('Merhaba', {})).toBe('Merhaba')
  })
})

describe('withoutContactLine', () => {
  it('strips the footer from assistant replies only', () => {
    const msgs = [
      { role: 'user', text: 'fiyat? 📞 İletişim: 0533 000 00 00' },
      { role: 'assistant', text: 'Merhaba\n\n📞 İletişim: 0533 000 00 00' },
    ]
    expect(withoutContactLine(msgs, AI)).toEqual([msgs[0], { role: 'assistant', text: 'Merhaba' }])
  })
})
