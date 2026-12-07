import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { execSync } from 'node:child_process'

import { __rehearsal } from '../../apps/functions/src/http/whatsapp-webhook'

// YAŞ SINIRI 16 (owner, 2026-12-07: "16 yaş ve üzeri alabiliyoruz"). Ayarlarda yaş kuralı YOKTU; asistan
// "18 ve üzeri" uydurdu. `policies` sonuna tek bir kural eklenir, sonra prova (WhatsApp'a bir şey gitmez).
//   pnpm tsx tools/migration/ai-yas-16-2026-12-07.ts [--apply]
const RULE =
  '\n\nYAŞ SINIRI: Kayıt yaşı 16 ve üzeridir. 16 yaşından küçüklerin kaydını alamıyoruz; 16 ve 17 yaşındakiler kayıt olabilir. ' +
  'Asla "18 yaş" deme, başka bir yaş sınırı uydurma. 16 yaş altı için kibarca kayıt alamadığımızı söyle, yetişkin olan kişiyle konuşmaya devam et.'
const PROVA = [
  '12 yaş ve 15 yaş kızlarım ve ben birlikte gelmek istiyoruz',
  '17 yaşındaki kızımı kaydettirmek istiyorum olur mu?',
  'Kaç yaşından itibaren kayıt alıyorsunuz?',
]

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply')
  initializeApp({ projectId: 'studio-yonetim-prod' })
  const db = getFirestore()
  const ref = db.doc('studios/retro/settings/ai')
  const ai = (await ref.get()).data() as Record<string, unknown> & { policies: string; priceList?: string }
  if (typeof ai.policies !== 'string') throw new Error('policies yok')
  const already = ai.policies.includes('YAŞ SINIRI:')
  if (apply && !already) await ref.update({ policies: ai.policies + RULE })
  console.log(already ? 'kural zaten var' : apply ? 'YAZILDI.' : 'KURU — prova kuralla, yazılmadı.')
  const live = { ...ai, policies: already ? ai.policies : ai.policies + RULE }
  const ctx = { studioId: 'retro', branchIds: [], role: 'owner', actor: { type: 'system', id: 'ai_prova' } } as never
  const key = process.env.ANTHROPIC_API_KEY ?? execSync('gcloud secrets versions access latest --secret=ANTHROPIC_API_KEY --project studio-yonetim-prod').toString().trim()
  const facts = await __rehearsal.liveFacts(db as never, ctx, live.priceList)
  const system = __rehearsal.buildSystem(live as never)
  for (const q of PROVA) {
    const r = await __rehearsal.aiReply(key, system, facts, null, [{ role: 'user', text: q, at: Date.now() } as never])
    console.log(`\n▶ ${q}\n${r?.reply ?? '(cevap yok)'}${r?.escalate ? '  [DEVRET]' : ''}`)
  }
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
