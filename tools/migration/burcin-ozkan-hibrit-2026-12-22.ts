import {
  FirestoreEntitlementRepository,
  FirestoreFinanceRepository,
  FirestoreMemberRepository,
  FirestoreReservationRepository,
  FirestoreStudioHours,
  adjustCredits,
  bookPastAttended,
  cancelEntitlement,
  cancelReservation,
  cancelSale,
  collect,
  discountSale,
  instant,
  money,
  systemClock,
  toMemberSnapshot,
  voidPayment,
  type BranchId,
  type ClassSessionId,
  type EntitlementId,
  type MemberId,
  type FinancePaymentMethod as PaymentMethod,
  type Product,
  type ReservationId,
  type TenantContext,
} from '@studio/core'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

import { grantBundleComponents } from '../../apps/web/src/server/sell-bundle'

// BURÇİN ÖZKAN — REFORMER PILATES 8 DERS → HİBRİT AYLIK 2 FITNESS + 1 PILATES (owner, 2026-12-22)
//
//   pnpm tsx tools/migration/burcin-ozkan-hibrit-2026-12-22.ts            # kuru çalışma
//   pnpm tsx tools/migration/burcin-ozkan-hibrit-2026-12-22.ts --apply    # yaz
//
// Işıl (22.12 12:17): 17.12 5.000 ₺ havale ile 1 ay 8 ders pilates almıştı; bugün 2 Fitness + 1 Pilates'e
// çevrildi, 500 ₺ fark bugün havale. Borcu yok → anlaşılan fiyat 5.500; katalog 5.850, 350 ₺ indirim.
// Başlangıç DEĞİŞMİYOR: 18.12.2026. 18.12 ve 22.12 pilates derslerine geldi → yeni pakette 4'ten 2 kalır.
//
// ADIMLAR (Elif Işık çevirmesiyle aynı use-case'ler):
//   1) cancelReservation — 22.12 12:00 (eski paketten hak tutuyor; iade)
//   2) voidPayment       — 17.12 5.000 havale (eski satıştan çözmek için)
//   3) cancelSale        — Reformer Pilates 8 Ders satışı
//   4) hibrit satış      — 5.850, başlangıç 18.12.2026, 30 gün (8 fitness girişi + 4 pilates)
//   5) discountSale      — 350 ₺ (manual, not) → 5.500
//   6) cancelEntitlement — eski 8 ders paketi
//   7) collect ×2        — 17.12 5.000 havale (eski saatiyle) + 22.12 500 havale (kasasız)
//   8) adjustCredits −1  — 18.12 10:30 dersi (katıldı) eski paketten düştü; yeni pakette de sayılsın
//   9) bookPastAttended  — 22.12 12:00 dersi yeni pilates hakkından, katıldı olarak

const STUDIO = 'retro'
const BRANCH = 'mutlukent'
const RUN = 'burcin-ozkan-hibrit-2026-12-22'
const APPLY = process.argv.includes('--apply')

const V = {
  memberId: 'mem_01MA1KQSFBHFVEGTWBC07J5BH4' as MemberId,
  eskiPaket: 'ent_01MA1KRGXXTFQ1ETMZBCF2BYHK' as EntitlementId,
  eskiSatis: 'sal_01MA1KRGXWSYGHJDP33BJFZY9H',
  eskiOdeme: 'pay_01MA1QP33M7K372XHVZSY29F0Q',
  rez22: 'res_01MA9JGV6BY8EDECDSC92EANM4' as ReservationId,
  rez18: 'res_01MA1KRWNX9FE48QSTYJ74RC8B',
  urun: 'prd_01KY7ZK0QKZVZYWZVNSVCPV5CZ', // Hibrit Aylık — 2 Fitness + 1 Pilates
  liste: 585_000,
  indirim: 35_000,
  baslangic: Date.parse('2026-12-18T00:00:00+03:00'),
} as const

const REASON =
  "Burçin Özkan Reformer Pilates 8 Ders'i Hibrit Aylık 2 Fitness + 1 Pilates'e çevirdi (5.500 ₺): 17.12 5.000 ₺ havale + " +
  '22.12 500 ₺ havale. Başlangıç 18.12.2026 değişmedi (owner, 2026-12-22).'
const NOTE_IND = "Hibrite çevirmede 5.500 ₺ anlaşıldı (5.000 + 500 fark, borç yok); katalog 5.850 (owner, 2026-12-22)."
const NOTE_18 = '18.12.2026 10:30 Reformer dersi iptal edilen 8 derslik paketten düşmüştü; hibrit pakete sayıldı (owner, 2026-12-22).'
const NOTE_22 = 'Paket hibrite çevrildi; 22.12 12:00 dersi (katıldı) yeni pakete yazılıyor (owner, 2026-12-22).'

const tl = (k: number): string => `${(k / 100).toLocaleString('tr-TR')} ₺`
const ms = (v: unknown): number => (v instanceof Timestamp ? v.toMillis() : Number(v ?? 0))
const gun = (t: number): string => new Date(t).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })

async function main(): Promise<void> {
  initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID ?? 'studio-yonetim-prod' })
  const db = getFirestore()
  const ctx = {
    studioId: STUDIO, actor: { type: 'platform_admin', id: `migration:${RUN}` }, branchIds: [BRANCH],
    correlationId: RUN, source: 'migration', role: 'platform_admin',
  } as unknown as TenantContext
  const fin = { repo: new FirestoreFinanceRepository(db), clock: systemClock }
  const ent = { repo: new FirestoreEntitlementRepository(db), clock: systemClock }
  const members = new FirestoreMemberRepository(db)
  const resDeps = {
    repo: new FirestoreReservationRepository(db), clock: systemClock, hours: new FirestoreStudioHours(db),
    policy: { getMemberOverride: async () => (await members.findById(ctx, V.memberId))?.restriction ?? null },
  }
  const dur = (m: string): never => { console.error(`DUR: ${m}`); process.exit(1) }
  const col = (c: string) => db.collection(`studios/${STUDIO}/${c}`)

  const [eP, eS, eO, r22, r18, urunDoc] = await Promise.all([
    col('entitlements').doc(V.eskiPaket).get(), col('sales').doc(V.eskiSatis).get(), col('payments').doc(V.eskiOdeme).get(),
    col('reservations').doc(V.rez22).get(), col('reservations').doc(V.rez18).get(), col('products').doc(V.urun).get(),
  ])
  if (eP.get('memberId') !== V.memberId || eP.get('productSnapshot.name') !== 'Reformer Pilates - 8 Ders') return dur('eski paket beklenen gibi değil.')
  if (eS.get('memberId') !== V.memberId || Number(eS.get('total.amount')) !== 500_000) return dur('eski satış beklenen gibi değil.')
  if (eO.get('memberId') !== V.memberId || Number(eO.get('amount.amount')) !== 500_000 || eO.get('method') !== 'bank_transfer') return dur('eski ödeme beklenen gibi değil.')
  if (r18.get('status') !== 'attended' || r18.get('entitlementId') !== V.eskiPaket) return dur('18.12 10:30 dersi beklenen gibi değil.')
  if (r22.get('memberId') !== V.memberId) return dur('22.12 rezervasyonu beklenen gibi değil.')
  if (urunDoc.get('name') !== 'Hibrit Aylık — 2 Fitness + 1 Pilates' || Number(urunDoc.get('priceInKurus')) !== V.liste) return dur('hibrit ürün beklenen gibi değil.')
  const product = { id: urunDoc.id, ...urunDoc.data() } as unknown as Product
  const sessionId = r22.get('classSessionId') as ClassSessionId
  const r22Start = ms(r22.get('sessionStartsAt'))

  const paketler = await col('entitlements').where('memberId', '==', V.memberId).get()
  const hibrit = paketler.docs.filter((d) => d.get('productId') === V.urun && d.get('status') !== 'cancelled')
  const satislar = await col('sales').where('memberId', '==', V.memberId).get()
  const hibritSatis = satislar.docs.find((s) => s.get('status') !== 'cancelled' && JSON.stringify(s.get('lines') ?? []).includes(V.urun))

  const tahsilatlar = [
    { id: `pay_${RUN}_1`, kurus: 500_000, at: ms(eO.get('receivedAt')), method: 'bank_transfer' as PaymentMethod },
    { id: `pay_${RUN}_2`, kurus: 50_000, at: Date.parse('2026-12-22T12:17:00+03:00'), method: 'bank_transfer' as PaymentMethod },
  ]
  const varMi = await Promise.all(tahsilatlar.map((t) => col('payments').doc(t.id).get()))

  console.log(`━━ BURÇİN ÖZKAN · ${APPLY ? 'UYGULANIYOR' : 'KURU ÇALIŞMA'}`)
  console.log(`   eski paket  : ${eP.get('productSnapshot.name')} · ${eP.get('status')} · ${JSON.stringify(eP.get('credits'))}`)
  console.log(`   1 rez iptal : ${gun(r22Start)} · ${r22.get('status')}${r22.get('status') === 'cancelled' ? ' — ZATEN İPTAL' : ''}`)
  console.log(`   2 ödeme ipt : ${V.eskiOdeme} · ${gun(ms(eO.get('receivedAt')))} · 5.000 ₺ havale${eO.get('voided') ? ' — ZATEN İPTAL' : ''}`)
  console.log(`   3 satış ipt : ${V.eskiSatis} 5.000${eS.get('status') === 'cancelled' ? ' — ZATEN İPTAL' : ''}`)
  console.log(`   4 hibrit    : ${product.name} · ${tl(V.liste)} · ${gun(V.baslangic)} → +30 gün${hibrit.length ? ` — ZATEN VAR (${hibrit.map((d) => d.id).join(', ')})` : ''}`)
  console.log(`   5 indirim   : ${tl(V.indirim)} (manual) → 5.500`)
  console.log(`   6 paket ipt : ${V.eskiPaket}${eP.get('status') === 'cancelled' ? ' — ZATEN İPTAL' : ''}`)
  tahsilatlar.forEach((t, i) => console.log(`   7 tahsil    : ${gun(t.at)} · ${tl(t.kurus)} ${t.method} · kasasız${varMi[i]!.exists ? ' — ZATEN VAR' : ''}`))
  console.log(`   8 hak       : pilates 4 → 3 (18.12 10:30 dersi)`)
  console.log(`   9 geçmiş    : ${gun(r22Start)} yeni pilates hakkından, katıldı → kalan 2`)
  if (!APPLY) { console.log('\n   --apply ile çalıştır.'); process.exit(0) }

  if (r22.get('status') === 'booked') {
    const r = await cancelReservation(resDeps, ctx, { reservationId: V.rez22, creditDecision: 'refund', reason: NOTE_22 })
    if (!r.ok) return dur(`22.12 iptal: ${JSON.stringify(r.error)}`)
    console.log('   ✓ 22.12 rezervasyonu iptal (hak iade)')
  }
  if (!eO.get('voided')) {
    const r = await voidPayment(fin, ctx, { paymentId: V.eskiOdeme, reason: REASON })
    if (!r.ok) return dur(`ödeme iptali: ${JSON.stringify(r.error)}`)
    console.log('   ✓ 17.12 5.000 havale iptal (hibrite yeniden yazılacak)')
  }
  if (eS.get('status') !== 'cancelled') {
    const r = await cancelSale(fin, ctx, { saleId: V.eskiSatis, reason: REASON })
    if (!r.ok) return dur(`satış iptali: ${JSON.stringify(r.error)}`)
    console.log('   ✓ 8 ders satışı iptal')
  }

  let saleId = hibritSatis?.id
  let yeniKuruldu = false
  if (hibrit.length === 0) {
    const r = await grantBundleComponents({ finance: fin, entitlements: ent } as never, ctx, {
      product, memberId: V.memberId, branchId: BRANCH as BranchId, primaryPriceKurus: V.liste, componentOverrides: null,
      validFromMs: V.baslangic, validUntilMs: null, method: 'bank_transfer' as never, note: REASON, payment: null,
    })
    if (!r.ok) return dur(`hibrit satışı: ${JSON.stringify(r.error)}`)
    saleId = r.value.saleId
    yeniKuruldu = true
    const d = await discountSale(fin, ctx, {
      saleId, discount: { reason: 'manual', amount: money(V.indirim), note: NOTE_IND, couponCode: null, referredByMemberId: null, grantedBy: ctx.actor },
    })
    if (!d.ok) return dur(`indirim: ${JSON.stringify(d.error)}`)
    console.log(`   ✓ hibrit satış ${saleId} · 350 ₺ indirim`)
  }
  if (!saleId) return dur('hibrit satışı bulunamadı.')

  if (eP.get('status') !== 'cancelled') {
    const r = await cancelEntitlement(ent, ctx, { entitlementId: V.eskiPaket, reason: REASON, refundPaymentId: null })
    if (!r.ok) return dur(`eski paket iptali: ${JSON.stringify(r.error)}`)
    console.log('   ✓ eski 8 ders paketi iptal')
  }

  for (const [i, t] of tahsilatlar.entries()) {
    if (varMi[i]!.exists) continue
    const r = await collect(fin, ctx, {
      paymentId: t.id, memberId: V.memberId, branchId: BRANCH as BranchId, amount: money(t.kurus), method: t.method,
      receivedAt: instant(t.at), drawerId: null, allowNoDrawer: true, giftCardCode: null, note: REASON,
      allocateTo: [{ saleId, amount: money(t.kurus), allocationId: `alc_${RUN}_${i + 1}` }],
    } as never)
    if (!r.ok) return dur(`tahsilat ${gun(t.at)}: ${JSON.stringify(r.error)} — yeniden çalıştır, yapılanlar atlanır.`)
    if (r.value.unallocated > 0) console.warn(`   UYARI: ${tl(r.value.unallocated)} tahsis edilemedi.`)
    console.log(`   ✓ ${gun(t.at)} ${tl(t.kurus)} ${t.method}`)
  }

  const yeni = (await col('entitlements').where('memberId', '==', V.memberId).get()).docs.filter(
    (d) => d.get('productId') === V.urun && d.get('status') !== 'cancelled',
  )
  const pil = yeni.find((d) => d.get('productSnapshot.category') === 'pilates_group')
  if (!pil) return dur('yeni pilates hakkı bulunamadı.')
  if (yeniKuruldu) {
    const r = await adjustCredits(ent, ctx, { entitlementId: pil.id as EntitlementId, delta: -1, reason: 'correction', note: NOTE_18 })
    if (!r.ok) return dur(`hak düzeltmesi: ${JSON.stringify(r.error)}`)
    console.log('   ✓ 18.12 10:30 dersi için 1 hak düşüldü')
  }

  const katildi22 = (await col('reservations').where('memberId', '==', V.memberId).where('classSessionId', '==', sessionId).get()).docs.some(
    (d) => d.get('status') === 'attended' && d.get('entitlementId') === pil.id,
  )
  if (!katildi22) {
    const m = await members.findById(ctx, V.memberId)
    if (!m) return dur('üye bulunamadı.')
    const r = await bookPastAttended(resDeps, ctx, {
      sessionId, entitlementId: pil.id as EntitlementId, memberId: V.memberId, memberSnapshot: toMemberSnapshot(m),
      earliest: instant(V.baslangic),
    })
    if (!r.ok) return dur(`22.12 geçmiş katılım: ${JSON.stringify(r.error)} — panelden "geçmiş derse ekle" ile yazın.`)
    console.log(`   ✓ 22.12 12:00 katıldı, yeni pakette (${r.value.reservationId})`)
  }

  const [s, ...es] = await Promise.all([col('sales').doc(saleId).get(), ...yeni.map((d) => col('entitlements').doc(d.id).get())])
  console.log(`\n✅ SATIŞ ${s.get('status')} · toplam ${tl(Number(s.get('total.amount')))} · ödenen ${tl(Number(s.get('paid.amount')))}`)
  for (const e of es) console.log(`   ${e.get('productSnapshot.category')} · ${e.get('status')} · ${gun(ms(e.get('validFrom')))} → ${gun(ms(e.get('validUntil')))} · ${JSON.stringify(e.get('credits') ?? null)} · giriş ${e.get('productSnapshot.entryAllowance') ?? '-'}`)
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
