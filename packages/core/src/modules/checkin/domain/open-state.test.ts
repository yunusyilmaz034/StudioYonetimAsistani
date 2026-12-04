import { describe, expect, it } from 'vitest'

import { instantFromISO, type Instant } from '../../../shared'

import { DEVICE_OFFLINE_AFTER_MS, NEW_OPENING_AFTER_MS, nextOnlineSince, studioOpenState } from './open-state'

const TR = 180
// İstanbul saatiyle 4 Aralık 2026.
const at = (hhmm: string): Instant => instantFromISO(`2026-12-04T${hhmm}:00+03:00`)
const dun = (hhmm: string): Instant => instantFromISO(`2026-12-03T${hhmm}:00+03:00`)

describe('nextOnlineSince', () => {
  it('ilk sinyal: hiç görülmemiş cihaz şimdi açıldı', () => {
    expect(nextOnlineSince(null, null, at('09:59'))).toBe(at('09:59'))
  })
  it('gece arasından sonra yeni açılış', () => {
    expect(nextOnlineSince(dun('21:03'), dun('09:58'), at('09:59'))).toBe(at('09:59'))
  })
  it('kısa kesinti açılışı SIFIRLAMAZ', () => {
    expect(nextOnlineSince(at('15:00'), at('09:59'), at('15:20'))).toBe(at('09:59'))
  })
  it('sınır: tam 3 saat yeni açılış değil, bir milisaniye fazlası öyle', () => {
    const last = at('12:00')
    expect(nextOnlineSince(last, at('09:59'), (last + NEW_OPENING_AFTER_MS) as Instant)).toBe(at('09:59'))
    expect(nextOnlineSince(last, at('09:59'), (last + NEW_OPENING_AFTER_MS + 1) as Instant)).toBe(last + NEW_OPENING_AFTER_MS + 1)
  })
  it('alanı olmayan eski kayıt, sinyal sürüyorsa şimdiyi alır', () => {
    expect(nextOnlineSince(at('10:00'), undefined, at('10:01'))).toBe(at('10:01'))
  })
})

describe('studioOpenState', () => {
  const giris = { active: true, lastSeenAt: at('14:00'), onlineSince: at('09:59') }
  const cikis = { active: true, lastSeenAt: at('13:58'), onlineSince: at('10:01') }

  it('biri konuşuyorsa açık; açılış en erken olan', () => {
    expect(studioOpenState([giris, cikis], at('14:01'), TR)).toEqual({ open: true, openedAt: at('09:59') })
  })
  it('sınır: tam 5 dk sessizlik hâlâ açık, bir milisaniye fazlası kapalı', () => {
    const d = [{ ...giris, lastSeenAt: at('14:00') }]
    expect(studioOpenState(d, (at('14:00') + DEVICE_OFFLINE_AFTER_MS) as Instant, TR).open).toBe(true)
    expect(studioOpenState(d, (at('14:00') + DEVICE_OFFLINE_AFTER_MS + 1) as Instant, TR).open).toBe(false)
  })
  it('akşam kapandı: açılış ve kapanış (en son susan)', () => {
    const d = [{ ...giris, lastSeenAt: at('21:03') }, { ...cikis, lastSeenAt: at('21:01') }]
    expect(studioOpenState(d, at('22:00'), TR)).toEqual({ open: false, openedAt: at('09:59'), closedAt: at('21:03') })
  })
  it('sabah henüz açılmadı: dünün saatleri GÖSTERİLMEZ', () => {
    const d = [{ active: true, lastSeenAt: dun('21:03'), onlineSince: dun('09:59') }]
    expect(studioOpenState(d, at('08:00'), TR)).toEqual({ open: false, openedAt: null, closedAt: null })
  })
  it('pasif cihaz sayılmaz', () => {
    expect(studioOpenState([{ ...giris, active: false }], at('14:01'), TR)).toEqual({ open: false, openedAt: null, closedAt: null })
  })
  it('açılışı bilinmeyen (eski kayıt) ama konuşan cihaz: açık, saat yok', () => {
    expect(studioOpenState([{ active: true, lastSeenAt: at('14:00') }], at('14:01'), TR)).toEqual({ open: true, openedAt: null })
  })
  it('hiç cihaz yok: kapalı', () => {
    expect(studioOpenState([], at('14:00'), TR)).toEqual({ open: false, openedAt: null, closedAt: null })
  })
})
