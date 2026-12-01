import { describe, expect, it } from 'vitest'

import type { OwnerDashboard } from '@/server/owner-dashboard'

import { DESK_LOCKED_WIDGETS, redactDeskLocked } from './desk-lock'
import { WIDGETS } from './registry'

const base = {
  today: { salesKurus: 2_500_000, collectedKurus: 7_150_000, salesByProduct: { prd_x: 2_500_000 }, checkIns: 54, bookings: 13 },
  balanceDueKurus: 3_085_000,
  activeMembers: 229,
  newMembers30d: 43,
} as unknown as OwnerDashboard

describe('Resepsiyon Special — pano kilidi', () => {
  it('kilitli kutuların beslendiği sayılar tarayıcıya gitmeden sıfırlanır', () => {
    const r = redactDeskLocked(base)
    expect(r.today.salesKurus).toBe(0)
    expect(r.today.collectedKurus).toBe(0)
    expect(r.today.salesByProduct).toEqual({})
    expect(r.balanceDueKurus).toBe(0)
    expect(r.activeMembers).toBe(0)
    expect(r.newMembers30d).toBe(0)
  })

  it('operasyon sayıları (giriş, rezervasyon) açık kalır', () => {
    const r = redactDeskLocked(base)
    expect(r.today.checkIns).toBe(54)
    expect(r.today.bookings).toBe(13)
  })

  it('kilit listesindeki her kimlik gerçek bir kutu — yazım hatası kilidi sessizce açmaz', () => {
    const ids = new Set(WIDGETS.map((w) => w.id))
    for (const id of DESK_LOCKED_WIDGETS) expect(ids.has(id)).toBe(true)
  })
})
