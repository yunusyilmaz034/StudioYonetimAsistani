import { describe, expect, it } from 'vitest'

import { instant } from '../../../shared'
import { healthDataPermission } from './decide'
import type { MemberConsent } from './member'

const consent = (health: boolean): MemberConsent => ({
  noticeVersion: 'n1',
  health: { granted: health, version: 'h1' },
  campaign: { granted: false, version: 'c1' },
  at: instant(1),
})

const GRACE = instant(1_000)
const before = instant(999)
const at = instant(1_000) // exactly the deadline is AFTER the grace — the boundary is exclusive

describe('healthDataPermission (owner, 2026-12-11 — seçenek A, geçiş 30 Ocak)', () => {
  it('YES in the app → allowed, with or without paper', () => {
    expect(healthDataPermission(consent(true), false, at, GRACE)).toEqual({ ok: true, value: { unverified: false } })
  })
  it('NO in the app → refused, even if an old paper form is archived (her newest statement wins)', () => {
    expect(healthDataPermission(consent(false), true, before, GRACE)).toEqual({ ok: false, error: { code: 'health_consent_declined' } })
  })
  it('never answered + signed paper form archived → allowed', () => {
    expect(healthDataPermission(undefined, true, at, GRACE)).toEqual({ ok: true, value: { unverified: false } })
  })
  it('never answered + no paper form, inside the transition → allowed but unverified (the desk is warned)', () => {
    expect(healthDataPermission(undefined, false, before, GRACE)).toEqual({ ok: true, value: { unverified: true } })
  })
  it('never answered + no paper form, at or after the deadline → refused', () => {
    expect(healthDataPermission(undefined, false, at, GRACE)).toEqual({ ok: false, error: { code: 'health_consent_missing' } })
  })
  it('a NO is refused even inside the transition', () => {
    expect(healthDataPermission(consent(false), false, before, GRACE)).toEqual({ ok: false, error: { code: 'health_consent_declined' } })
  })
})
