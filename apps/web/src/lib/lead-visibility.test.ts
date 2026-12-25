import { describe, expect, it } from 'vitest'

import { humanRepliedSinceUser, lastUserAtOf, leadHiddenReason, leadRowHidden, leadTooOld, reminderAt, THINKING_DAYS } from './lead-visibility'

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

describe('hatırlatma (owner, 2026-12-23)', () => {
  const NOW2 = Date.parse('2026-12-23T12:38:00+03:00')
  it('seçenek → stüdyo gününün 00:00ı', () => {
    expect(reminderAt('tomorrow', NOW2)).toBe(Date.parse('2026-12-24T00:00:00+03:00'))
    expect(reminderAt('3d', NOW2)).toBe(Date.parse('2026-12-26T00:00:00+03:00'))
    expect(reminderAt('1w', NOW2)).toBe(Date.parse('2026-12-30T00:00:00+03:00'))
    expect(reminderAt('2w', NOW2)).toBe(Date.parse('2027-01-06T00:00:00+03:00'))
    expect(reminderAt('1m', NOW2)).toBe(Date.parse('2027-01-23T00:00:00+03:00'))
  })
  it('gece yarısından sonra (UTC hâlâ önceki gün) yarın = İstanbul yarını', () => {
    expect(reminderAt('tomorrow', Date.parse('2026-12-23T01:30:00+03:00'))).toBe(Date.parse('2026-12-24T00:00:00+03:00'))
  })
  it('1 ay: ayın sonu taşmaz (31 Ocak → 28 Şubat)', () => {
    expect(reminderAt('1m', Date.parse('2027-01-31T10:00:00+03:00'))).toBe(Date.parse('2027-02-28T00:00:00+03:00'))
  })
  it('hatırlatma gününe kadar susar, o gün döner — cevap vermiş olsak bile', () => {
    const f = { status: 'ongoing', note: 'x', at: NOW2 - GUN, remindAt: NOW2 + GUN }
    const c = { status: 'human', humanRepliedAt: NOW2 - GUN, messages: [u(NOW2 - 2 * GUN), a(NOW2 - GUN)], leadFollowUp: f }
    expect(leadHiddenReason(c, NOW2)).toBe('reminder')
    expect(leadHiddenReason(c, NOW2 + GUN)).toBeNull()
  })
  it('hatırlatma beklerken kişi yazarsa hemen döner', () => {
    const f = { status: 'thinking', note: '', at: NOW2 - GUN, remindAt: NOW2 + 7 * GUN }
    expect(leadHiddenReason({ messages: [u(NOW2 - 1000)], leadFollowUp: f }, NOW2)).toBeNull()
  })
  it('sadece not, hatırlatma yok → görünür (her gün)', () => {
    const f = { status: null, note: 'aradım', at: NOW2 - GUN, remindAt: null }
    expect(leadHiddenReason({ messages: [u(NOW2 - 2 * GUN)], leadFollowUp: f }, NOW2)).toBeNull()
  })
  it('kapatan özel sonuç → kalıcı düşer', () => {
    const f = { status: 'o_baska', closesLead: true, note: '', at: NOW2 - GUN, remindAt: null }
    expect(leadHiddenReason({ messages: [u(NOW2 - 2 * GUN)], leadFollowUp: f }, NOW2)).toBe('declined')
  })
  it('eski "düşünecek" kaydı (remindAt alanı yok) 7 gün kuralıyla kalır', () => {
    const f = { status: 'thinking', note: '', at: NOW2 - 2 * GUN }
    expect(leadHiddenReason({ messages: [u(NOW2 - 3 * GUN)], leadFollowUp: f }, NOW2)).toBe('thinking')
  })
})

describe('operatör bekliyor satırı (owner, 2026-12-24)', () => {
  const N = Date.parse('2026-12-24T20:00:00+03:00')
  it('not + hatırlatma yazıldıysa hatırlatma gününe kadar susar, o gün döner (Hülya Şen)', () => {
    const c = { messages: [u(N - 4 * 3_600_000)], leadFollowUp: { status: 'o_kayit', note: '', at: N - 3_600_000, remindAt: N + 2 * GUN } }
    expect(leadRowHidden(c, N, true)).toBe(true)
    expect(leadRowHidden(c, N + 2 * GUN, true)).toBe(false)
  })
  it('lead kapatan sonuç → bir daha gelmez', () => {
    const c = { messages: [u(N - GUN)], leadFollowUp: { status: 'x', closesLead: true, note: '', at: N - 1000, remindAt: null } }
    expect(leadRowHidden(c, N, true)).toBe(true)
  })
  it('nottan SONRA kişi yeniden yazdıysa hemen döner', () => {
    const c = { messages: [u(N - 1000)], leadFollowUp: { status: 'ongoing', note: '', at: N - GUN, remindAt: N + 5 * GUN } }
    expect(leadRowHidden(c, N, true)).toBe(false)
  })
  it('not yok, yalnızca insan cevabı → operatör bekleyen satır yine görünür (eski kural)', () => {
    const c = { status: 'human', humanRepliedAt: N - 1000, messages: [u(N - GUN), a(N - 1000)] }
    expect(leadRowHidden(c, N, true)).toBe(false)
    expect(leadRowHidden(c, N, false)).toBe(true)
  })
})

describe('yedi gün sınırı (owner, 2026-12-25)', () => {
  const N = Date.parse('2026-12-25T12:00:00+03:00')
  it('6 gün 23 saat önce yazışılan satır kalır, tam 7 gün olan düşer', () => {
    expect(leadTooOld({ lastAt: N - 7 * GUN + 3_600_000 }, N, false)).toBe(false)
    expect(leadTooOld({ lastAt: N - 7 * GUN }, N, false)).toBe(true)
  })
  it('operatör bekleyen satır yaşına bakılmadan görünür', () => {
    expect(leadTooOld({ lastAt: N - 20 * GUN }, N, true)).toBe(false)
  })
  it('hatırlatma günü gelmiş eski satır görünür, henüz gelmemişse sınır uygulanır', () => {
    const f = { status: 'thinking', note: '', at: N - 14 * GUN, remindAt: N - 1000 }
    expect(leadTooOld({ lastAt: N - 15 * GUN, messages: [u(N - 15 * GUN)], leadFollowUp: f }, N, false)).toBe(false)
    expect(leadTooOld({ lastAt: N - 15 * GUN, messages: [u(N - 15 * GUN)], leadFollowUp: { ...f, remindAt: N + GUN } }, N, false)).toBe(true)
  })
})
