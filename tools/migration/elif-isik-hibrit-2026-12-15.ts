import {
  FirestoreEntitlementRepository,
  FirestoreFinanceRepository,
  FirestoreMemberRepository,
  FirestoreReservationRepository,
  FirestoreStudioHours,
  adjustCredits,
  bookReservation,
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

// ELİF IŞIK — REFORMER PILATES 8 DERS → HİBRİT AYLIK 2 PILATES + 1 FITNESS (owner, 2026-12-15)
//
//   pnpm tsx tools/migration/elif-isik-hibrit-2026-12-15.ts            # kuru çalışma
//   pnpm tsx tools/migration/elif-isik-hibrit-2026-12-15.ts --apply    # yaz
//
// Owner: 11.12 5.000 ₺ nakit ile 8 ders pilates aldı; bugün 2 Pilates + 1 Fitness'a çevirdi, kalan 1.500 ₺ havale
// (bankaya geldi). Paket bugünden başlar. Fiyat 6.500'e anlaşıldı → katalog 6.850, 350 ₺ indirim ("a", owner).
//
// ADIMLAR (Sevim Yerkan çevirmesiyle aynı use-case'ler):
//   1) cancelReservation — 18.12 18:30 (eski paketin hakkını tutuyor; iade) → 8'de yeniden açılır
//   2) voidPayment       — 11.12 5.000 nakit (eski satıştan çözmek için)
//   3) cancelSale        — Reformer Pilates 8 Ders satışı
//   4) hibrit satış      — 6.850, başlangıç 15.12.2026, 30 gün (8 pilates + 4 fitness girişi)
//   5) discountSale      — 350 ₺ (manual, not)
//   6) cancelEntitlement — eski 8 ders paketi
//   7) collect ×2        — 11.12 5.000 nakit (eski saatiyle, KASASIZ: 11.12 kasası kapandı, bugünkü kasa şişmesin)
//                          + 15.12 1.500 havale (kasasız)
//   8) adjustCredits −1  — bugünkü 20:00 dersi (katıldı) eski paketten düştü; yeni pakette de sayılsın
//   9) bookReservation   — 18.12 18:30 yeni pilates hakkından

const STUDIO = 'retro'
const BRANCH = 'mutlukent'
const RUN = 'elif-isik-hibrit-2026-12-15'
const APPLY = process.argv.includes('--apply')

const V = {
  memberId: 'mem_01KXN38S1NEQTARWFDPWPZ1292' as MemberId,
  eskiPaket: 'ent_01M9JFS0P1YP9J7EN89BZ175EJ' as EntitlementId,
  eskiSatis: 'sal_01M9JFS0NCR1E7RQRSRYR4P5H7',
  eskiOdeme: 'pay_01M9JFS0NCR1E7RQRSRYR4P5H7',
  rez18: 'res_01M9JFZVM9MADD8XQQ2J8C868P' as ReservationId,
  rez15: 'res_01M9T098HPWPC92RZN59Z9JZER',
  urun: 'prd_01KY7ZK0HG5RV65F51B9XX9M96', // Hibrit Aylık — 2 Pilates + 1 Fitness
  liste: 685_000,
  indirim: 35_000,
  baslangic: Date.parse('2026-12-15T00:00:00+03:00'),
} as const

const REASON =
  "Elif Işık Reformer Pilates 8 Ders'i Hibrit Aylık 2 Pilates + 1 Fitness'a çevirdi (6.500 ₺): 11.12 5.000 ₺ nakit + " +
  '15.12 1.500 ₺ havale. Başlangıç 15.12.2026 (owner, 2026-12-15).'
const NOTE_IND = 'Hibrite çevirmede 6.500 ₺ anlaşıldı; katalog 6.850 (owner, 2026-12-15).'
const NOTE_15 = '15.12.2026 20:00 Reformer dersi iptal edilen 8 derslik paketten düşmüştü; hibrit pakete sayıldı (owner, 2026-12-15).'
const NOTE_18 = 'Paket hibrite çevrildi; 18.12 rezervasyonu yeni pakete taşınıyor (owner, 2026-12-15).'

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

  const [eP, eS, eO, r18, r15, urunDoc] = await Promise.all([
    col('entitlements').doc(V.eskiPaket).get(), col('sales').doc(V.eskiSatis).get(), col('payments').doc(V.eskiOdeme).get(),
    col('reservations').doc(V.rez18).get(), col('reservations').doc(V.rez15).get(), col('products').doc(V.urun).get(),
  ])
  if (eP.get('memberId') !== V.memberId || eP.get('productSnapshot.name') !== 'Reformer Pilates - 8 Ders') return dur('eski paket beklenen gibi değil.')
  if (eS.get('memberId') !== V.memberId || Number(eS.get('total.amount')) !== 500_000) return dur('eski satış beklenen gibi değil.')
  if (eO.get('memberId') !== V.memberId || Number(eO.get('amount.amount')) !== 500_000 || eO.get('method') !== 'cash') return dur('eski ödeme beklenen gibi değil.')
  if (r15.get('status') !== 'attended' || r15.get('entitlementId') !== V.eskiPaket) return dur('15.12 20:00 dersi beklenen gibi değil.')
  if (urunDoc.get('name') !== 'Hibrit Aylık — 2 Pilates + 1 Fitness' || Number(urunDoc.get('priceInKurus')) !== V.liste) return dur('hibrit ürün beklenen gibi değil.')
  const product = { id: urunDoc.id, ...urunDoc.data() } as unknown as Product
  const sessionId = r18.get('classSessionId') as ClassSessionId
  const r18Start = ms(r18.get('sessionStartsAt'))

  // Yeniden çalıştırma: bu betiğin kurduğu hibrit paketler.
  const paketler = await col('entitlements').where('memberId', '==', V.memberId).get()
  const hibrit = paketler.docs.filter((d) => d.get('productId') === V.urun && d.get('status') !== 'cancelled')
  const satislar = await col('sales').where('memberId', '==', V.memberId).get()
  const hibritSatis = satislar.docs.find((s) => s.get('status') !== 'cancelled' && JSON.stringify(s.get('lines') ?? []).includes(V.urun))

  const tahsilatlar = [
    { id: `pay_${RUN}_1`, kurus: 500_000, at: ms(eO.get('receivedAt')), method: 'cash' as PaymentMethod },
    { id: `pay_${RUN}_2`, kurus: 150_000, at: Date.now(), method: 'bank_transfer' as PaymentMethod },
  ]
  const varMi = await Promise.all(tahsilatlar.map((t) => col('payments').doc(t.id).get()))

  console.log(`━━ ELİF IŞIK · ${APPLY ? 'UYGULANIYOR' : 'KURU ÇALIŞMA'}`)
  console.log(`   eski paket  : ${eP.get('productSnapshot.name')} · ${eP.get('status')} · ${JSON.stringify(eP.get('credits'))}`)
  console.log(`   1 rez iptal : ${gun(r18Start)} · ${r18.get('status')}${r18.get('status') === 'cancelled' ? ' — ZATEN İPTAL' : ''}`)
  console.log(`   2 ödeme ipt : ${V.eskiOdeme} · ${gun(ms(eO.get('receivedAt')))} · 5.000 ₺ nakit${eO.get('voided') ? ' — ZATEN İPTAL' : ''}`)
  console.log(`   3 satış ipt : ${V.eskiSatis} 5.000${eS.get('status') === 'cancelled' ? ' — ZATEN İPTAL' : ''}`)
  console.log(`   4 hibrit    : ${product.name} · ${tl(V.liste)} · ${gun(V.baslangic)} → +30 gün${hibrit.length ? ` — ZATEN VAR (${hibrit.map((d) => d.id).join(', ')})` : ''}`)
  console.log(`   5 indirim   : ${tl(V.indirim)} (manual) → 6.500`)
  console.log(`   6 paket ipt : ${V.eskiPaket}${eP.get('status') === 'cancelled' ? ' — ZATEN İPTAL' : ''}`)
  tahsilatlar.forEach((t, i) => console.log(`   7 tahsil    : ${gun(t.at)} · ${tl(t.kurus)} ${t.method} · kasasız${varMi[i]!.exists ? ' — ZATEN VAR' : ''}`))
  console.log(`   8 hak       : pilates 8 → 7 (15.12 20:00 dersi)`)
  console.log(`   9 rez       : ${gun(r18Start)} yeni pilates hakkından → kalan 6`)
  if (!APPLY) { console.log('\n   --apply ile çalıştır.'); process.exit(0) }

  if (r18.get('status') === 'booked') {
    const r = await cancelReservation(resDeps, ctx, { reservationId: V.rez18, creditDecision: 'refund', reason: NOTE_18 })
    if (!r.ok) return dur(`18.12 iptal: ${JSON.stringify(r.error)}`)
    console.log('   ✓ 18.12 rezervasyonu iptal (hak iade)')
  }
  if (!eO.get('voided')) {
    const r = await voidPayment(fin, ctx, { paymentId: V.eskiOdeme, reason: REASON })
    if (!r.ok) return dur(`ödeme iptali: ${JSON.stringify(r.error)}`)
    console.log('   ✓ 11.12 5.000 nakit iptal (hibrite yeniden yazılacak)')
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
      validFromMs: V.baslangic, validUntilMs: null, method: 'cash' as never, note: REASON, payment: null,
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
    const r = await adjustCredits(ent, ctx, { entitlementId: pil.id as EntitlementId, delta: -1, reason: 'correction', note: NOTE_15 })
    if (!r.ok) return dur(`hak düzeltmesi: ${JSON.stringify(r.error)}`)
    console.log('   ✓ 15.12 20:00 dersi için 1 hak düşüldü')
  }

  const acik18 = (await col('reservations').where('memberId', '==', V.memberId).where('classSessionId', '==', sessionId).get()).docs.some(
    (d) => d.get('status') === 'booked',
  )
  if (!acik18) {
    const m = await members.findById(ctx, V.memberId)
    if (!m) return dur('üye bulunamadı.')
    const r = await bookReservation(resDeps, ctx, { sessionId, entitlementId: pil.id as EntitlementId, memberId: V.memberId, memberSnapshot: toMemberSnapshot(m) })
    if (!r.ok) return dur(`18.12 rezervasyonu: ${JSON.stringify(r.error)} — panelden elle rezerve edin.`)
    console.log(`   ✓ 18.12 rezervasyonu yeni pakette (${r.value.reservationId})`)
  }

  const [s, ...es] = await Promise.all([col('sales').doc(saleId).get(), ...yeni.map((d) => col('entitlements').doc(d.id).get())])
  console.log(`\n✅ SATIŞ ${s.get('status')} · toplam ${tl(Number(s.get('total.amount')))} · ödenen ${tl(Number(s.get('paid.amount')))}`)
  for (const e of es) console.log(`   ${e.get('productSnapshot.category')} · ${e.get('status')} · ${gun(ms(e.get('validFrom')))} → ${gun(ms(e.get('validUntil')))} · ${JSON.stringify(e.get('credits') ?? null)} · giriş ${e.get('productSnapshot.entryAllowance') ?? '-'}`)
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
