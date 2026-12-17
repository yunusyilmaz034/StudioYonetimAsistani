import { describe, expect, it } from 'vitest'

import { humanRepliedSinceUser, lastUserAtOf, leadHiddenReason, THINKING_DAYS } from './lead-visibility'

const GUN = 86_400_000
const NOW = Date.parse('2026-12-17T12:00:00+03:00')
const u = (at: number) => ({ role: 'user', at })
const a = (at: number) => ({ role: 'assistant', at })

describe('lead visibility (owner, 2026-12-17)', () => {
  it('AI cevap verdi, insan yazmadı → görünür', () => {
    expect(leadHiddenReason({ status: 'ai', messages: [u(NOW - GUN), a(NOW - GUN + 5000)] }, NOW)).toBeNull()
  })

  it('insan cevap verdi, kişi o zamandan beri yazmadı → düşer', () => {
    const c = { status: 'human', humanRepliedAt: NOW - GUN + 60_000, messages: [u(NOW - GUN), a(NOW - GUN + 60_000)] }
    expect(leadHiddenReason(c, NOW)).toBe('replied')
  })

  it('insan cevap verdi ama kişi yeniden yazdı → geri gelir', () => {
    const c = { status: 'human', humanRepliedAt: NOW - GUN, messages: [a(NOW - GUN), u(NOW - 1000)] }
    expect(leadHiddenReason(c, NOW)).toBeNull()
  })

  it('eski sohbet: status human + son söz bizde → cevaplanmış sayılır', () => {
    expect(humanRepliedSinceUser({ status: 'human', messages: [u(1), a(2)] })).toBe(true)
    expect(humanRepliedSinceUser({ status: 'human', messages: [a(1), u(2)] })).toBe(false)
    expect(humanRepliedSinceUser({ status: 'ai', messages: [u(1), a(2)] })).toBe(false)
  })

  it('Instagram lastUserAt alanı mesajlardan önce gelir', () => {
    expect(lastUserAtOf({ lastUserAt: 42, messages: [u(7)] })).toBe(42)
    expect(lastUserAtOf({ messages: [u(7), a(9)] })).toBe(7)
    expect(lastUserAtOf({})).toBe(0)
  })

  it('Düşünmüyor → kalıcı düşer; sonra yazarsa geri gelir', () => {
    const f = { status: 'declined' as const, note: '', at: NOW - 30 * GUN }
    expect(leadHiddenReason({ messages: [u(NOW - 31 * GUN)], leadFollowUp: f }, NOW)).toBe('declined')
    expect(leadHiddenReason({ messages: [u(NOW - 1000)], leadFollowUp: f }, NOW)).toBeNull()
  })

  it(`Düşünecek → ${THINKING_DAYS} gün susar; tam sınırda geri gelir`, () => {
    const at = NOW - THINKING_DAYS * GUN
    const msgs = [u(at - GUN)]
    expect(leadHiddenReason({ messages: msgs, leadFollowUp: { status: 'thinking', note: '', at: at + 1 } }, NOW)).toBe('thinking')
    expect(leadHiddenReason({ messages: msgs, leadFollowUp: { status: 'thinking', note: '', at } }, NOW)).toBeNull()
  })

  it('Devam ediyor / açmadı → satırı bu kural susturmaz', () => {
    const msgs = [u(NOW - 2 * GUN)]
    expect(leadHiddenReason({ messages: msgs, leadFollowUp: { status: 'ongoing', note: 'x', at: NOW - GUN } }, NOW)).toBeNull()
    expect(leadHiddenReason({ messages: msgs, leadFollowUp: { status: 'no_answer', note: '', at: NOW - GUN } }, NOW)).toBeNull()
  })
})
