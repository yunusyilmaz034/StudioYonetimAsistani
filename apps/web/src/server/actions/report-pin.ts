'use server'

import { requireTenantContext } from '../auth'
import { allowRate } from '../rate-limit'
import { changePin, changeReportPin, lockPin, lockReports, pinIsDefault, reportPinIsDefault, unlockPin, unlockReports, verifyPin, verifyReportPin } from '../report-pin'

// Rapor PIN'inin dış kapısı. Üç iş: kilidi aç, kilitle, PIN'i değiştir.
//
// PIN'in KENDİSİ hiçbir zaman dışarı çıkmıyor — ne buradan, ne ayarlar ekranından. Dışarı çıkan tek
// şey "hiç değiştirilmemiş mi" bilgisi, ve o bir uyarı için gerekli.
const OWNER = ['owner', 'platform_admin'] as const
// KİLİDİ AÇMAK masaya da açık (owner, 2026-10-08): Kasa ekranı resepsiyonun da ekranı ve bugünden
// öncesi orada PIN'li. Burada kanıt rol değil PIN'in kendisi — bilen açar. Raporlar yine role bağlı
// (`loadReportAction` owner ister), yani bu genişleme resepsiyona rapor açmaz.
const DESK = ['owner', 'receptionist', 'platform_admin'] as const

export async function unlockReportsAction(input: unknown): Promise<{ ok: true } | { ok: false; code: 'wrong_pin' | 'too_many' }> {
  const pin = typeof input === 'string' ? input : ''
  const ctx = await requireTenantContext(DESK)
  // Altı hane, tek tek denenebilir. Oturum zaten owner'ın ama kapının arkasındaki kişi owner
  // olmayabilir — bu kilidin bütün varlık sebebi o. On dakikada beş deneme.
  if (!(await allowRate(String(ctx.studioId), 'report_pin', 5, 10 * 60 * 1000))) {
    return { ok: false, code: 'too_many' }
  }
  if (!(await verifyReportPin(String(ctx.studioId), pin))) return { ok: false, code: 'wrong_pin' }
  await unlockReports(String(ctx.studioId), String(ctx.actor.id))
  return { ok: true }
}

export async function lockReportsAction(): Promise<{ ok: true }> {
  await requireTenantContext(OWNER)
  await lockReports()
  return { ok: true }
}

export async function reportPinStatusAction(): Promise<{ varsayilan: boolean }> {
  const ctx = await requireTenantContext(OWNER)
  return { varsayilan: await reportPinIsDefault(String(ctx.studioId)) }
}

export async function changeReportPinAction(input: unknown): Promise<{ ok: true } | { ok: false; code: 'wrong_pin' | 'weak_pin' }> {
  const p = (input ?? {}) as { current?: unknown; next?: unknown }
  const ctx = await requireTenantContext(OWNER)
  return changeReportPin(
    String(ctx.studioId),
    String(ctx.actor.id),
    typeof p.current === 'string' ? p.current : '',
    typeof p.next === 'string' ? p.next : '',
  )
}

// ── RESEPSİYON SPECIAL (owner, 2026-12-01) ──────────────────────────────────────────────────
// Panodaki para/üye sayısı kutuları ve Üyeler listesi. Aynı mekanizma, ayrı sır (`../report-pin`).
// Kilidi açmak HER rol için aynı soru: masada açık duran oturum çoğu zaman owner'ın — kanıt rol
// değil şifrenin kendisi. Değiştirmek yalnızca owner'da, rapor PIN'i gibi.
export async function unlockDeskAction(input: unknown): Promise<{ ok: true } | { ok: false; code: 'wrong_pin' | 'too_many' }> {
  const pin = typeof input === 'string' ? input : ''
  const ctx = await requireTenantContext(DESK)
  if (!(await allowRate(String(ctx.studioId), 'desk_pin', 5, 10 * 60 * 1000))) {
    return { ok: false, code: 'too_many' }
  }
  if (!(await verifyPin('desk', String(ctx.studioId), pin))) return { ok: false, code: 'wrong_pin' }
  await unlockPin('desk', String(ctx.studioId), String(ctx.actor.id))
  return { ok: true }
}

export async function deskPinStatusAction(): Promise<{ varsayilan: boolean }> {
  const ctx = await requireTenantContext(OWNER)
  return { varsayilan: await pinIsDefault('desk', String(ctx.studioId)) }
}

export async function changeDeskPinAction(input: unknown): Promise<{ ok: true } | { ok: false; code: 'wrong_pin' | 'weak_pin' }> {
  const p = (input ?? {}) as { current?: unknown; next?: unknown }
  const ctx = await requireTenantContext(OWNER)
  return changePin(
    'desk',
    String(ctx.studioId),
    String(ctx.actor.id),
    typeof p.current === 'string' ? p.current : '',
    typeof p.next === 'string' ? p.next : '',
  )
}

/** "Kilitle" (owner, 2026-12-02): açılan kilidi 15 dakikayı beklemeden kapatır. Şifre gerekmez — kapatmak erişim vermez. */
export async function lockDeskAction(): Promise<{ ok: true }> {
  await requireTenantContext(DESK)
  await lockPin('desk')
  return { ok: true }
}
