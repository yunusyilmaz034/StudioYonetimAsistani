import {
  FirestoreEntitlementRepository,
  adjustEntries,
  amendEntitlement,
  expireEntitlement,
  instant,
  systemClock,
  type EntitlementId,
  type TenantContext,
} from '@studio/core'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// FERAYİ YAZICI + DİLEK AKSÖZ — HİBRİT AYLIK FİTNESS GİRİŞLERİ (owner, 2026-12-24)
//
//   pnpm tsx tools/migration/feraye-dilek-hibrit-giris-2026-12-24.ts            # kuru çalışma
//   pnpm tsx tools/migration/feraye-dilek-hibrit-giris-2026-12-24.ts --apply    # yaz
//
// 11.12'de ikisi de Hibrit Aylık — 2 Pilates + 1 Fitness yeniledi, resepsiyon 1 pilates + 1 fitness
// hediye etti (paket 9 pilates + 5 fitness, 14.12–13.01). Pilates doğru, dokunulmuyor.
//
// DİLEK: yeni paketin tarihi düzenlenirken panel eski kasım paketini aynı kartta gösterdiği için
// kasım paketinin tarihleri de 14.12–13.01'e kaydı (asıl 16.11–16.12). Kasım paketi açık kaldı,
// 24.12 fitness girişi ondan düştü.
//   1) kasım fitness paketine 1 giriş iade (24.12 girişi ona ait değil)
//   2) kasım paketi (pilates + fitness) asıl tarihlerine: 16.11–16.12, sonra süresi dolmuş
//   3) yeni fitness paketinde kalan 4 (5 hak − 24.12)
// FERAYİ: 15.12 girişi o gün hâlâ geçerli kasım paketinden düştü; imza föyü ve resepsiyon yeni
// paketten sayıyor (owner onayı). Yeni fitness paketinde kalan 3 (5 hak − 15.12 − 24.12).
// Kasım paketi 16.12'de zaten kapandı; ona dokunulmuyor.

const STUDIO = 'retro'
const RUN = 'feraye-dilek-hibrit-giris-2026-12-24'
const APPLY = process.argv.includes('--apply')

const DILEK = 'mem_01M2FH2RTERFX3DQJ15BZKPK73'
const FERAYE = 'mem_01M2FGT7PZ4TZV1VWHGNS5DFWX'
const D_KASIM_P = 'ent_01M74VE8WBBHBZ9QFZZC7V08E1' as EntitlementId
const D_KASIM_F = 'ent_01M74VE90WTCYC11MVXAB8ZVDR' as EntitlementId
const D_YENI_F = 'ent_01M9J3NXB0EPH7M6F7PKMTWYJE' as EntitlementId
const F_YENI_F = 'ent_01M9J3T6QYQXFP8GF101CVM4XJ' as EntitlementId
const KASIM_FROM = 1794776400000 // 16.11.2026 00:00 TR — satıştaki asıl başlangıç
const KASIM_UNTIL = 1797368400000 // 16.12.2026 00:00 TR

const REASON =
  "11.12'de yeni hibrit paket düzenlenirken kasım paketinin tarihleri de yanlışlıkla 14.12–13.01'e kaydı; asıl 16.11–16.12'ye geri alındı (owner, 2026-12-24)."
const NOTE_D_IADE = '24.12 fitness girişi kasım paketine değil yeni pakete ait; kasım paketine iade (owner, 2026-12-24).'
const NOTE_D_YENI = '24.12 fitness girişi yeni pakete yazıldı: 5 haktan 4 kalır (owner, 2026-12-24, imza föyü).'
const NOTE_F_YENI = '15.12 fitness girişi kasım paketinden düşmüştü; föy ve resepsiyon yeni paketten sayıyor: 5 haktan 3 kalır (owner, 2026-12-24).'

async function main(): Promise<void> {
  initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID ?? 'studio-yonetim-prod' })
  const db = getFirestore()
  const ctx = {
    studioId: STUDIO, actor: { type: 'platform_admin', id: `migration:${RUN}` }, branchIds: ['mutlukent'],
    correlationId: RUN, source: 'migration', role: 'platform_admin',
  } as unknown as TenantContext
  const deps = { repo: new FirestoreEntitlementRepository(db), clock: systemClock }
  const dur = (m: string): never => { console.error(`DUR: ${m}`); process.exit(1) }
  const get = async (id: EntitlementId) => (await deps.repo.getEntitlement(ctx, id)) ?? dur(`${id} yok`)
  const used = (e: { entryLedger: { consumed: number; restored: number; revoked?: number } }) =>
    e.entryLedger.consumed - e.entryLedger.restored + (e.entryLedger.revoked ?? 0)
  const d = (t: number) => new Date(t).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul' })

  // Her şeyi yazmadan önce beklenen durumda mı kontrol et.
  const [kp, kf, dy, fy] = await Promise.all([get(D_KASIM_P), get(D_KASIM_F), get(D_YENI_F), get(F_YENI_F)])
  for (const [e, mem] of [[kp, DILEK], [kf, DILEK], [dy, DILEK], [fy, FERAYE]] as const)
    if (String(e.memberId) !== mem || e.status !== 'active') dur(`${e.id}: üye/durum beklenmedik (${e.status})`)
  if (Number(kp.validUntil) !== 1799787600000 || Number(kf.validUntil) !== 1799787600000) dur('kasım paketi tarihleri beklenen (13.01) değil')
  if (kp.credits?.held) dur('kasım pilates paketinde tutulan kredi var')
  if (used(kf) !== 3 || kf.productSnapshot.entryAllowance !== 4) dur(`Dilek kasım fitness: kullanılan ${used(kf)}/4 bekleniyordu 3`)
  if (used(dy) !== 0 || dy.productSnapshot.entryAllowance !== 5) dur(`Dilek yeni fitness: kullanılan ${used(dy)}/5 bekleniyordu 0`)
  if (used(fy) !== 1 || fy.productSnapshot.entryAllowance !== 5) dur(`Feraye yeni fitness: kullanılan ${used(fy)}/5 bekleniyordu 1`)

  console.log(APPLY ? '── UYGULANIYOR ──' : '── KURU ÇALIŞMA ──')
  console.log(`DİLEK  kasım fitness: kalan ${4 - used(kf)}/4 → 2/4 (24.12 iadesi)`)
  console.log(`DİLEK  kasım paketi (pilates+fitness): ${d(Number(kp.validFrom))}–${d(Number(kp.validUntil))} → ${d(KASIM_FROM)}–${d(KASIM_UNTIL)}, süresi doldu`)
  console.log(`DİLEK  yeni fitness: kalan ${5 - used(dy)}/5 → 4/5`)
  console.log(`FERAYİ yeni fitness: kalan ${5 - used(fy)}/5 → 3/5`)
  console.log('Pilates: değişmiyor (ikisinde 9 hak, 4 kullanıldı, 1 25.12 için tutuluyor)')
  if (!APPLY) return console.log('\nkuru çalışma — hiçbir şey yazılmadı')

  const ok = (r: { ok: boolean; error?: unknown }, what: string): void => { if (!r.ok) dur(`${what}: ${JSON.stringify(r.error)}`) }
  ok(await adjustEntries(deps, ctx, { entitlementId: D_KASIM_F, targetRemaining: 2, note: NOTE_D_IADE }), 'Dilek kasım iade')
  for (const id of [D_KASIM_P, D_KASIM_F]) {
    ok(await amendEntitlement(deps, ctx, { entitlementId: id, patch: { validFrom: instant(KASIM_FROM), validUntil: instant(KASIM_UNTIL) }, reason: REASON }), `${id} tarih`)
    ok(await expireEntitlement(deps, ctx, id), `${id} süre doldu`)
  }
  ok(await adjustEntries(deps, ctx, { entitlementId: D_YENI_F, targetRemaining: 4, note: NOTE_D_YENI }), 'Dilek yeni fitness')
  ok(await adjustEntries(deps, ctx, { entitlementId: F_YENI_F, targetRemaining: 3, note: NOTE_F_YENI }), 'Feraye yeni fitness')

  for (const id of [D_KASIM_P, D_KASIM_F, D_YENI_F, F_YENI_F]) {
    const e = await get(id)
    console.log(`  ${id.slice(-5)} ${e.productSnapshot.category} ${e.status} ${d(Number(e.validFrom))}–${d(Number(e.validUntil))}`, e.productSnapshot.entryAllowance != null ? `kalan giriş ${e.productSnapshot.entryAllowance - used(e)}/${e.productSnapshot.entryAllowance}` : `kredi ${JSON.stringify(e.credits)}`)
  }
  console.log('\nyazıldı')
}

void main()
