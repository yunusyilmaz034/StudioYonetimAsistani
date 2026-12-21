import {
  FirestoreFinanceRepository,
  collect,
  discountSale,
  instant,
  money,
  systemClock,
  voidPayment,
  type BranchId,
  type MemberId,
  type TenantContext,
} from '@studio/core'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// ÖZLEM CİVELEK — PT 16 DERS: 11.000 ₺ KART + 10.000 ₺ NAKİT = 21.000 ₺ (Işıl + owner, 2026-12-21)
//
//   pnpm tsx tools/migration/fix-ozlem-civelek-kart-nakit-2026-12-21.ts            # kuru çalışma
//   pnpm tsx tools/migration/fix-ozlem-civelek-kart-nakit-2026-12-21.ts --apply    # yaz
//
// Işıl: *"11 kredi kartı, 10 bin nakit olarak düzeltir misin"*. Owner: seçenek 2 — fiyat 21.000 ₺
// (yarısı kart fiyatından 11.000, yarısı nakit fiyatından 10.000; katalog kart 22.000 / nakit 20.000).
// Kayıtta: 21.12 17:49 tek ödeme 22.000 ₺ kart, satış 22.000 ₺ kapalı.
// Sıra (Seher Yıldız 2026-10-14 ile aynı yol): 1) kart ödemesi iptal → borç 22.000 · 2) 1.000 ₺ fark
// `discountSale` → borç 21.000 · 3) 11.000 kart + 10.000 nakit (Merkez Kasa), aynı saat → borç 0.
// KASA: bugünün nakdi +10.000; kart −11.000.

const STUDIO = 'retro'
const BRANCH = 'mutlukent'
const RUN = 'fix-ozlem-civelek-kart-nakit-2026-12-21'
const APPLY = process.argv.includes('--apply')

const V = {
  memberId: 'mem_01MACD3PF3NZSKW8D8RRYPK40T',
  saleId: 'sal_01MACH7XJXR5PAX81M7JAXCFTS',
  eski: 'pay_01MACH7XJXR5PAX81M7JAXCFTS',
  cashDrawer: 'drw_01KXGHV45ZJ91XCHHSNGN7A00H',
  farkKurus: 100_000,
  odemeler: [
    { id: `pay_${RUN}_1`, kurus: 1_100_000, method: 'credit_card' as const },
    { id: `pay_${RUN}_2`, kurus: 1_000_000, method: 'cash' as const },
  ],
} as const

const REASON =
  'Özlem Civelek PT 16 Ders: 11.000 ₺ kredi kartı + 10.000 ₺ nakit, toplam 21.000 ₺. Önceki kayıt (22.000 ₺ tek kart ' +
  'ödemesi) yanlıştı (Işıl/owner, 2026-12-21).'

const tl = (k: number): string => `${(k / 100).toLocaleString('tr-TR')} ₺`

async function main(): Promise<void> {
  initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID ?? 'studio-yonetim-prod' })
  const db = getFirestore()
  const ctx = {
    studioId: STUDIO,
    actor: { type: 'platform_admin', id: `migration:${RUN}` },
    branchIds: [BRANCH],
    correlationId: RUN,
    source: 'migration',
    role: 'platform_admin',
  } as unknown as TenantContext
  const fin = { repo: new FirestoreFinanceRepository(db), clock: systemClock }
  const dur = (m: string): never => { console.error(`DUR: ${m}`); process.exit(1) }
  const doc = (c: string, id: string) => db.doc(`studios/${STUDIO}/${c}/${id}`).get()

  const oku = async () => {
    const [satis, eski, ...yeni] = await Promise.all([doc('sales', V.saleId), doc('payments', V.eski), ...V.odemeler.map((o) => doc('payments', o.id))])
    return { satis: satis!, eski: eski!, yeni }
  }
  const d = await oku()
  if (!d.satis.exists || d.satis.get('memberId') !== V.memberId) return dur('satış tanıdaki gibi değil.')
  if (!d.eski.exists || d.eski.get('memberId') !== V.memberId || Number(d.eski.get('amount.amount')) !== 2_200_000) return dur('eski ödeme tanıdaki gibi değil.')
  const at = d.eski.get('receivedAt').toMillis() as number
  const indirim = ((d.satis.get('discounts') as { amount: { amount: number } }[] | undefined) ?? []).reduce((t, x) => t + Number(x.amount.amount), 0)
  if (indirim !== 0 && indirim !== V.farkKurus) return dur(`satışta beklenmeyen indirim: ${tl(indirim)}`)

  console.log(`━━ ÖZLEM CİVELEK · satış ${d.satis.get('status')} · toplam ${tl(Number(d.satis.get('total.amount')))} · ödenen ${tl(Number(d.satis.get('paid.amount')))} · indirim ${tl(indirim)}`)
  console.log(`\n── ${APPLY ? 'UYGULANIYOR' : 'KURU ÇALIŞMA'} ──`)
  console.log(`   iptal : ${V.eski} · ${tl(2_200_000)} ${d.eski.get('method')}${d.eski.get('voided') ? ' — ZATEN İPTAL' : ''}`)
  console.log(`   fark  : ${tl(V.farkKurus)}${indirim ? ' — ZATEN YAZILMIŞ' : ''}`)
  V.odemeler.forEach((o, i) => console.log(`   tahsil: ${new Date(at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })} · ${tl(o.kurus)} ${o.method}${d.yeni[i]!.exists ? ' — ZATEN VAR' : ''}`))
  console.log(`   sebep : ${REASON}`)
  if (!APPLY) { console.log('\n   --apply ile çalıştır.'); process.exit(0) }

  if (!d.eski.get('voided')) {
    const r = await voidPayment(fin, ctx, { paymentId: V.eski, reason: REASON })
    if (!r.ok) return dur(`iptal: ${JSON.stringify(r.error)}`)
    console.log('   ✓ 22.000 ₺ kart ödemesi iptal')
  }
  if (!indirim) {
    const r = await discountSale(fin, ctx, {
      saleId: V.saleId,
      discount: { reason: 'manual', amount: money(V.farkKurus), note: REASON, couponCode: null, referredByMemberId: null, grantedBy: ctx.actor },
    })
    if (!r.ok) return dur(`fark: ${JSON.stringify(r.error)} — ödeme iptal edildi, borç 22.000 görünür. Betiği yeniden çalıştır.`)
    console.log('   ✓ 1.000 ₺ fark')
  }
  for (const [i, o] of V.odemeler.entries()) {
    if (d.yeni[i]!.exists) continue
    const r = await collect(fin, ctx, {
      paymentId: o.id,
      memberId: V.memberId as MemberId,
      branchId: BRANCH as BranchId,
      amount: money(o.kurus),
      method: o.method,
      receivedAt: instant(at),
      drawerId: o.method === 'cash' ? V.cashDrawer : null,
      giftCardCode: null,
      note: REASON,
      allocateTo: [{ saleId: V.saleId, amount: money(o.kurus), allocationId: `alc_${RUN}_${i + 1}` }],
    })
    if (!r.ok) return dur(`tahsilat ${o.method}: ${JSON.stringify(r.error)} — betiği yeniden çalıştır, yapılanlar atlanır.`)
    if (r.value.unallocated > 0) console.warn(`   UYARI: ${tl(r.value.unallocated)} tahsis edilemedi.`)
    console.log(`   ✓ ${tl(o.kurus)} ${o.method}`)
  }

  const s = await oku()
  console.log(`\n✅ SON DURUM · satış ${s.satis.get('status')} · toplam ${tl(Number(s.satis.get('total.amount')))} · ödenen ${tl(Number(s.satis.get('paid.amount')))}`)
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
