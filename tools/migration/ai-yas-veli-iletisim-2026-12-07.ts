import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { execSync } from 'node:child_process'

import { __rehearsal } from '../../apps/functions/src/http/whatsapp-webhook'

// (owner, 2026-12-07) 1) "16 yaşından küçükler ebeveyn imzası ile kayıt olabilirler" — ai-yas-16'daki
// "16 altı alınmaz" kuralının yerine. 2) Her AI cevabından sonra ayrı mesajla iletişim numarası (contactLine,
// kodu: apps/functions/src/http/contact-line.ts — functions deploy'u gerekir). Prova WhatsApp'a gitmez.
//   pnpm tsx tools/migration/ai-yas-veli-iletisim-2026-12-07.ts [--apply]
const RULE =
  'YAŞ SINIRI: 16 yaş ve üzeri doğrudan kayıt olabilir. 16 yaşından küçükler ebeveyn (veli) imzasıyla kayıt olabilir — ' +
  'kayıt sırasında veli imzası alınır. Asla "18 yaş" deme, kayıt alamayız deme, başka bir yaş sınırı uydurma.'
const CONTACT = '📞 İletişim numaramız: 0533 199 41 23'
const PROVA = [
  '12 yas ,15 yaş kizlarim ve ben birlikte gelmek istiyoruz hatta fiyatta bize özel bir indirim olursa 1 kisi daha getirebiliriz',
  '17 yaşındaki kızımı kaydettirmek istiyorum olur mu?',
  'Kaç yaşından itibaren kayıt alıyorsunuz?',
]

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply')
  initializeApp({ projectId: 'studio-yonetim-prod' })
  const db = getFirestore()
  const ref = db.doc('studios/retro/settings/ai')
  const ai = (await ref.get()).data() as Record<string, unknown> & { policies: string; priceList?: string }
  const m = ai.policies.match(/YAŞ SINIRI:[^\n]*/g)
  if (!m || m.length !== 1) throw new Error(`YAŞ SINIRI satırı tek değil: ${m?.length}`)
  const policies = ai.policies.replace(m[0], RULE)
  if (apply) await ref.update({ policies, contactLine: CONTACT })
  console.log(apply ? 'YAZILDI.' : 'KURU — yazılmadı.')
  const live = { ...ai, policies }
  const ctx = { studioId: 'retro', branchIds: [], role: 'owner', actor: { type: 'system', id: 'ai_prova' } } as never
  const key = process.env.ANTHROPIC_API_KEY ?? execSync('gcloud secrets versions access latest --secret=ANTHROPIC_API_KEY --project studio-yonetim-prod').toString().trim()
  const facts = await __rehearsal.liveFacts(db as never, ctx, live.priceList)
  const system = __rehearsal.buildSystem(live as never)
  for (const q of apply ? [] : PROVA) {
    const r = await __rehearsal.aiReply(key, system, facts, null, [{ role: 'user', text: q, at: Date.now() } as never])
    console.log(`\n▶ ${q}\n${r?.reply ?? '(cevap yok)'}${r?.escalate ? '  [DEVRET]' : ''}`)
  }
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
