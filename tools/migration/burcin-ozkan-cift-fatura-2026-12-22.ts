import {
  FirestoreFinanceRepository,
  FirestoreInvoiceRepository,
  markInvoiceIssued,
  revertInvoice,
  systemClock,
  type TenantContext,
} from '@studio/core'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// BURÇİN ÖZKAN — ÇİFT e-ARŞİV DÜZELTMESİ (owner, 2026-12-22)
//
//   pnpm tsx tools/migration/burcin-ozkan-cift-fatura-2026-12-22.ts            # kuru çalışma
//   pnpm tsx tools/migration/burcin-ozkan-cift-fatura-2026-12-22.ts --apply    # yaz
//
// 17.12 5.000 ₺ havale (pay_01MA1QP33M7K372XHVZSY29F0Q) IS02026000000021 ile faturalanmıştı. Hibrite çevirmede
// (burcin-ozkan-hibrit-2026-12-22) o ödeme iptal edilip aynı tutar/saatle yeniden yazıldı; fatura listesi iptal
// ödemeyi göstermediği için yenisi faturasız göründü ve IS02026000000029 kesildi. Owner 29'u Paraşüt'te iptal etti.
// Bu betik yeni ödemenin işaretini 29'dan çözer ve "21 ile faturalı" olarak işaretler (Paraşüt'e dokunmaz).

const STUDIO = 'retro'
const RUN = 'burcin-ozkan-cift-fatura-2026-12-22'
const APPLY = process.argv.includes('--apply')
const PAYMENT = 'pay_burcin-ozkan-hibrit-2026-12-22_1'
const REASON = "IS02026000000029 Paraşüt'te iptal edildi: aynı 5.000 ₺ için IS02026000000021 (17.12) zaten kesilmişti; ödeme iptal edilip yeniden yazıldığı için çift kesildi (owner, 2026-12-22)."
const NOTE = 'IS02026000000021 ile faturalı — 17.12 ödemesi (pay_01MA1QP33M7K372XHVZSY29F0Q) hibrite çevirmede yeniden yazıldı; 29 iptal (owner, 2026-12-22).'

async function main(): Promise<void> {
  initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID ?? 'studio-yonetim-prod' })
  const db = getFirestore()
  const ctx = {
    studioId: STUDIO, actor: { type: 'platform_admin', id: `migration:${RUN}` }, branchIds: ['mutlukent'],
    correlationId: RUN, source: 'migration', role: 'platform_admin',
  } as unknown as TenantContext
  const deps = { repo: new FirestoreFinanceRepository(db), invoices: new FirestoreInvoiceRepository(db), clock: systemClock }
  const [mark] = await deps.invoices.listInvoiceMarks(ctx, [PAYMENT])
  console.log(`━━ ${APPLY ? 'UYGULANIYOR' : 'KURU ÇALIŞMA'} · şu an: issued=${mark?.issued} no=${mark?.documentNo ?? '-'} not=${mark?.note ?? '-'}`)
  if (mark?.issued && mark.documentNo === null && mark.note === NOTE) { console.log('   zaten düzeltilmiş.'); process.exit(0) }
  if (!mark?.issued || mark.documentNo !== 'IS02026000000029') { console.error('DUR: işaret beklenen gibi değil.'); process.exit(1) }
  console.log('   1 revertInvoice   — 29 çözülür')
  console.log('   2 markInvoiceIssued — e_archive, 5.000 ₺, not: 21 ile faturalı')
  if (!APPLY) process.exit(0)
  const r = await revertInvoice(deps, ctx, { paymentId: PAYMENT, reason: REASON })
  if (!r.ok) { console.error(JSON.stringify(r.error)); process.exit(1) }
  const m = await markInvoiceIssued(deps, ctx, { paymentId: PAYMENT, note: NOTE, invoicedKurus: 500_000, document: 'e_archive' })
  if (!m.ok) { console.error(JSON.stringify(m.error)); process.exit(1) }
  const [after] = await deps.invoices.listInvoiceMarks(ctx, [PAYMENT])
  console.log(`✅ issued=${after?.issued} doc=${after?.document} no=${after?.documentNo ?? '-'} not=${after?.note}`)
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
