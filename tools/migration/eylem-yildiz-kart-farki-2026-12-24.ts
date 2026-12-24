import {
  FirestoreEntitlementRepository,
  FirestoreFinanceRepository,
  amendEntitlement,
  cancelSale,
  instant,
  money,
  sell,
  systemClock,
  voidPayment,
  type EntitlementId,
  type MemberId,
  type TenantContext,
} from '@studio/core'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// EYLEM YILDIZ — NAKİT 2.500 YAZILDI, KARTLA 2.750 ALINDI (owner, 2026-12-24).
//
//   pnpm tsx tools/migration/eylem-yildiz-kart-farki-2026-12-24.ts            # kuru çalışma
//   pnpm tsx tools/migration/eylem-yildiz-kart-farki-2026-12-24.ts --apply    # yaz
//
// 10.12'de Reformer Pilates - 4 Ders nakit fiyatından (2.500) satıldı; bugün 19:01 tahsilat NAKİT 2.500
// olarak yazıldı. Owner: ödeme kredi kartıyla 2.750 alındı (250 ₺ kart farkı).
//
// Burcu Akça (2026-09-29) ile aynı yol — kapanmış bir satışın tutarını artıran işlem yok:
//   1) voidPayment — 24.12 nakit 2.500 (kasaya o nakit girmedi; kasa bakiyesi düzelir)
//   2) cancelSale  — 2.500'lük satış
//   3) sell        — aynı paket (aynı entitlement) 2.750, KREDİ KARTI 2.750, ödeme saati korunur (24.12 19:01)
//   4) amendEntitlement — anlaşılan tutar 2.750
// Paket, dersler, tarihler değişmez. Bu ödeme için e-Arşiv kesilmemiş (eArchiveJobs yok) — çift fatura riski yok.

const STUDIO = 'retro'
const BRANCH = 'mutlukent'
const RUN = 'eylem-yildiz-kart-farki-2026-12-24'
const APPLY = process.argv.includes('--apply')
const REASON =
  'Tahsilat nakit 2.500 ₺ olarak yazılmıştı; ödeme kredi kartıyla 2.750 ₺ alındı (250 ₺ kart farkı). Satış ve tahsilat ' +
  'kart tutarından yeniden kuruldu (owner, 2026-12-24).'

const V = {
  memberId: 'mem_01KXN38ZFEYTTA1KJH6EH88XVJ',
  saleId: 'sal_01M9G70W3M4NYFMAEAQR66G162',
  paymentId: 'pay_01MAMCHP291D0ZPF8JHM9NA6W7',
  entitlementId: 'ent_01M9G70W3NCMVD61YXBCTQ4N7B',
  productId: 'prd_01KY8AWC2G1FJAT6F1PD2BWVT9',
  urun: 'Reformer Pilates - 4 Ders',
  yanlis: 250_000,
  dogru: 275_000,
  odemeMs: 1798128064611, // 24.12.2026 19:01:04 — para o an girdi
} as const

const tl = (k: number) => `${(k / 100).toLocaleString('tr-TR')} ₺`

async function main(): Promise<void> {
  initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID ?? 'studio-yonetim-prod' })
  const db = getFirestore()
  const ctx = {
    studioId: STUDIO, actor: { type: 'platform_admin', id: `migration:${RUN}` }, branchIds: [BRANCH],
    correlationId: RUN, source: 'migration', role: 'platform_admin',
  } as unknown as TenantContext
  const fin = { repo: new FirestoreFinanceRepository(db), clock: systemClock }
  const entDeps = { repo: new FirestoreEntitlementRepository(db), clock: systemClock }
  const doc = (c: string, id: string) => db.doc(`studios/${STUDIO}/${c}/${id}`).get()
  const dur = (m: string): never => { console.error(`DUR: ${m}`); process.exit(1) }

  const [s, p, e, yeni, job] = await Promise.all([
    doc('sales', V.saleId), doc('payments', V.paymentId), doc('entitlements', V.entitlementId),
    doc('sales', `sal_${RUN}`), doc('eArchiveJobs', V.paymentId),
  ])
  if (!s.exists || !p.exists || !e.exists) dur('kayıtlardan biri yok')
  if (yeni.exists) { console.log('DUR: düzeltme zaten uygulanmış.'); return }
  if (job.exists) dur('bu ödeme için e-Arşiv işi var — önce faturaya bak')
  if (s.get('status') !== 'settled' || Number(s.get('total.amount')) !== V.yanlis) dur(`satış ${s.get('status')} ${tl(Number(s.get('total.amount')))}`)
  if (p.get('voided') || p.get('method') !== 'cash' || Number(p.get('amount.amount')) !== V.yanlis) dur('ödeme beklenen (nakit 2.500, iptal değil) durumda değil')
  if (String(p.get('memberId')) !== V.memberId || String(e.get('memberId')) !== V.memberId) dur('üye uyuşmuyor')

  console.log(APPLY ? '── UYGULANIYOR ──' : '── KURU ÇALIŞMA ──')
  console.log(`EYLEM YILDIZ · ${V.urun} · ${e.get('status')}`)
  console.log(`  şimdi : satış ${tl(V.yanlis)} · tahsilat NAKİT ${tl(V.yanlis)} (24.12 19:01, kasada)`)
  console.log(`  sonra : satış ${tl(V.dogru)} · tahsilat KREDİ KARTI ${tl(V.dogru)} (24.12 19:01) · kalan borç 0`)
  console.log(`  kasa  : bugünkü nakit kasadan ${tl(V.yanlis)} düşer (nakit girmedi)`)
  if (!APPLY) return console.log('\nkuru çalışma — hiçbir şey yazılmadı')

  const vo = await voidPayment(fin, ctx, { paymentId: V.paymentId, reason: REASON })
  if (!vo.ok) dur(`ödeme iptali: ${JSON.stringify(vo.error)}`)
  const ca = await cancelSale(fin, ctx, { saleId: V.saleId, reason: REASON })
  if (!ca.ok) dur(`satış iptali: ${JSON.stringify(ca.error)}`)
  const sold = await sell(fin, ctx, {
    saleId: `sal_${RUN}`, memberId: V.memberId as MemberId, branchId: BRANCH as never,
    lines: [{ productId: V.productId as never, description: V.urun, quantity: 1, unitPrice: money(V.dogru), entitlementId: V.entitlementId as never, giftCardId: null }],
    discounts: [], discountCeilingPercent: null,
    payment: {
      paymentId: `pay_${RUN}`, allocationId: `alc_${RUN}`, amount: money(V.dogru), method: 'credit_card',
      receivedAt: instant(V.odemeMs), drawerId: null, giftCardCode: null, note: REASON,
    },
  })
  if (!sold.ok) dur(`yeni satış: ${JSON.stringify(sold.error)}`)
  const am = await amendEntitlement(entDeps, ctx, { entitlementId: V.entitlementId as EntitlementId, patch: { priceAgreed: money(V.dogru) }, reason: REASON })
  if (!am.ok) dur(`paket tutarı: ${JSON.stringify(am.error)}`)

  const [s2, p2, e2] = await Promise.all([doc('sales', `sal_${RUN}`), doc('payments', `pay_${RUN}`), doc('entitlements', V.entitlementId)])
  console.log(`✓ satış ${tl(Number(s2.get('total.amount')))} ${s2.get('status')} · tahsilat ${p2.get('method')} ${tl(Number(p2.get('amount.amount')))} · paket ${e2.get('status')} anlaşılan ${tl(Number(e2.get('priceAgreed.amount')))}`)
}

void main()
