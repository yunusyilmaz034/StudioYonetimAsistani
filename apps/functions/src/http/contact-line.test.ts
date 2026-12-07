import { describe, expect, it } from 'vitest'

import { contactLineOf } from './contact-line'

describe('contactLineOf', () => {
  it('returns the trimmed line when set', () => {
    expect(contactLineOf({ contactLine: '  📞 İletişim: 0533 000 00 00 ' })).toBe('📞 İletişim: 0533 000 00 00')
  })
  it.each([undefined, {}, { contactLine: '' }, { contactLine: '   ' }])('sends nothing when unset (%j)', (ai) => {
    expect(contactLineOf(ai)).toBeNull()
  })
})
