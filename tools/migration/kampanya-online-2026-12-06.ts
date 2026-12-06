import { FirestoreCatalogRepository, systemClock, updateProduct, type ProductId, type TenantContext } from '@studio/core'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// KAMPANYA ONLINE (owner, 2026-12-06: "siteden ve online satın alanlara kampanyalı fiyatlar, taksit kampanyasını
// da dahil etmeliyiz").
//   · Fitness 3/6/12 Aylık + Reformer 8 Ders: ürün açıklaması kampanya satırı olur. `/uyelik` (panel) ve
//     sitenin uyelik.html'i açıklamayı API'den canlı okur — kampanya bitince açıklama boşaltılır, deploy yok.
//   · Reformer 8 Ders: online 5.500 ₺ (kart fiyatı) → 5.000 ₺ tek fiyat (kampanya fiyatı; hibrit 1+1 emsali).
// Hediye ay/ders ÜRÜNE eklenmez (süre 90/180/365 gün, 8 ders kalır): üyeliği resepsiyon kurar (OR-29), hediyeyi orada ekler.
//
//   pnpm tsx tools/migration/kampanya-online-2026-12-06.ts            (kuru)
//   pnpm tsx tools/migration/kampanya-online-2026-12-06.ts --apply

const STUDIO = 'retro'
const RUN = 'kampanya-online-2026-12-06'
const TAKSIT = 'kartla peşin fiyatına 3 taksit'
const PLAN: ReadonlyArray<{ id: string; name: string; description: string; price?: { from: number; fromCash: number | null; to: number } }> = [
  { id: 'prd_01KXJD2CW08CNP08KJRSW34DRR', name: 'Fitness - 3 Aylık', description: `🎁 Kampanya: +1 ay hediye · ${TAKSIT}` },
  { id: 'prd_01KXJD2D1EMQRC6C0RD777VG2Y', name: 'Fitness - 6 Aylık', description: `🎁 Kampanya: +2 ay hediye · ${TAKSIT}` },
  { id: 'prd_01KZBDCZYNYPBDZXSNRVGGPXJE', name: 'Fitness - 12 Aylık', description: `🎁 Kampanya: +3 ay hediye · ${TAKSIT}` },
  {
    id: 'prd_01KXJD2CHDK9EA6RM869W45J60',
    name: 'Reformer Pilates - 8 Ders',
    description: '🎁 Kampanya: +1 ders hediye · kredi kartı geçer',
    price: { from: 550_000, fromCash: 500_000, to: 500_000 },
  },
]

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply')
  initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID ?? 'studio-yonetim-prod' })
  const db = getFirestore()
  const ctx = {
    studioId: STUDIO, actor: { type: 'platform_admin', id: `migration:${RUN}` }, branchIds: [], correlationId: RUN, source: 'migration', role: 'platform_admin',
  } as unknown as TenantContext
  const deps = { repo: new FirestoreCatalogRepository(db), clock: systemClock }
  const dur = (m: string): never => { console.error(`DUR: ${m}`); process.exit(1) }
  console.log(apply ? '── UYGULANIYOR ──\n' : '── KURU ÇALIŞMA ──\n')

  for (const p of PLAN) {
    const cur = await deps.repo.getProduct(ctx, p.id as ProductId)
    if (!cur) return dur(`${p.id} yok`)
    if (cur.name !== p.name) return dur(`${p.id}: ad "${cur.name}", beklenen "${p.name}"`)
    if (cur.description) return dur(`${p.name}: açıklama zaten dolu ("${cur.description}") — üzerine yazmıyorum`)
    const c = cur as unknown as { priceInKurus: number; cashPriceInKurus?: number | null }
    if (p.price && (c.priceInKurus !== p.price.from || (c.cashPriceInKurus ?? null) !== p.price.fromCash)) {
      return dur(`${p.name}: fiyat beklenenden farklı (${c.priceInKurus}/${c.cashPriceInKurus})`)
    }
    console.log(`${p.name}: açıklama → "${p.description}"${p.price ? ` · fiyat ${c.priceInKurus / 100} (nakit ${c.cashPriceInKurus! / 100}) → ${p.price.to / 100} tek fiyat` : ''}`)
    if (!apply) continue
    const r = await updateProduct(deps, ctx, {
      ...cur,
      productId: p.id as ProductId,
      description: p.description,
      ...(p.price ? { priceInKurus: p.price.to, cashPriceInKurus: null } : {}),
    })
    if (!r.ok) return dur(`${p.name}: ${JSON.stringify(r.error)}`)
    console.log('  ✓ yazıldı')
  }
  if (!apply) console.log('\nUygulamak için --apply')
  process.exit(0)
}
void (process.argv.includes("--ai") ? aiPilatesLink() : main())

// ── AI: pilates online price now matches the campaign (5.000), so the assistant may send its link too.
// Run separately: pnpm tsx tools/migration/kampanya-online-2026-12-06.ts --ai [--apply]
async function aiPilatesLink(): Promise<void> {
  const apply = process.argv.includes('--apply')
  initializeApp({ projectId: 'studio-yonetim-prod' })
  const ref = getFirestore().doc(`studios/${STUDIO}/settings/ai`)
  const c = String((await ref.get()).get('campaign') ?? '')
  const OLD = 'Pilates, hibrit ya da PT için uzaktan kayıt isteyene link GÖNDERME:'
  const NEW = '- Reformer Pilates 8 Ders (5.000 TL, +1 ders hediye): https://panel.pilatesfitnessbyisil.com/uyelik?s=retro&p=prd_01KXJD2CHDK9EA6RM869W45J60\n'
  const ANCHOR = '- Fitness 12 Aylık (22.000 TL): https://panel.pilatesfitnessbyisil.com/uyelik?s=retro&p=prd_01KZBDCZYNYPBDZXSNRVGGPXJE\n'
  if (c.split(OLD).length !== 2 || c.split(ANCHOR).length !== 2) { console.error('DUR: kampanya metni beklenenden farklı'); process.exit(1) }
  const next = c.replace(ANCHOR, ANCHOR + NEW).replace(OLD, 'Hibrit ya da PT için uzaktan kayıt isteyene link GÖNDERME:').replace('Fitness kampanyasını anlattıktan sonra', 'Fitness ya da pilates kampanyasını anlattıktan sonra')
  console.log(apply ? 'AI: pilates linki eklendi' : 'AI: kuru — pilates linki eklenecek')
  if (apply) await ref.update({ campaign: next })
  process.exit(0)
}
