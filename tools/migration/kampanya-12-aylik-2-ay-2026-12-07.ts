import { FirestoreCatalogRepository, systemClock, updateProduct, type ProductId, type TenantContext } from '@studio/core'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// 12 AYLIK HEDİYE +3 → +2 AY (owner, 2026-12-07: "12 ay da +3 ay değil +2 ay olacak").
// AI ayarlarının her metin alanı + SSS cevapları ve 12 Aylık ürün açıklaması. "+3 ay" yalnız 12 Aylık için geçiyor.
//   pnpm tsx tools/migration/kampanya-12-aylik-2-ay-2026-12-07.ts [--apply]
const RUN = 'kampanya-12-aylik-2-ay-2026-12-07'
const P12 = 'prd_01KZBDCZYNYPBDZXSNRVGGPXJE'
const SWAPS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\+ ?3 ay hediye/g, '+2 ay hediye'],
  [/12 aylık \+3 ay/gi, '12 aylık +2 ay'],
]
const fix = (t: string): string => SWAPS.reduce((s, [re, to]) => s.replace(re, (m) => (m.startsWith('12') ? m.slice(0, -5) + '+2 ay' : to)), t)

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply')
  initializeApp({ projectId: 'studio-yonetim-prod' })
  const db = getFirestore()
  const ref = db.doc('studios/retro/settings/ai')
  const ai = (await ref.get()).data() as Record<string, unknown>
  const next: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(ai)) {
    if (typeof v === 'string' && fix(v) !== v) next[k] = fix(v)
    if (k === 'faq' && Array.isArray(v)) {
      const f = (v as { q: string; a: string }[]).map((x) => ({ ...x, a: fix(x.a) }))
      if (JSON.stringify(f) !== JSON.stringify(v)) next[k] = f
    }
  }
  const after = JSON.stringify({ ...ai, ...next })
  if (/3 ay hediye|12 aylık \+3/i.test(after)) throw new Error('eski ifade kaldı')
  console.log('AI alanları:', Object.keys(next).join(', '))

  const ctx = { studioId: 'retro', actor: { type: 'platform_admin', id: `migration:${RUN}` }, branchIds: [], correlationId: RUN, source: 'migration', role: 'platform_admin' } as unknown as TenantContext
  const deps = { repo: new FirestoreCatalogRepository(db), clock: systemClock }
  const cur = await deps.repo.getProduct(ctx, P12 as ProductId)
  if (!cur || cur.name !== 'Fitness - 12 Aylık') throw new Error('12 Aylık bulunamadı')
  const desc = fix(cur.description)
  if (desc === cur.description) throw new Error(`açıklama beklenenden farklı: ${cur.description}`)
  console.log(`12 Aylık açıklama: "${cur.description}" → "${desc}"`)
  if (!apply) return console.log('KURU — --apply ile yaz.')
  await ref.update(next)
  const r = await updateProduct(deps, ctx, { ...cur, productId: P12 as ProductId, description: desc })
  if (!r.ok) throw new Error(JSON.stringify(r.error))
  console.log('YAZILDI.')
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
