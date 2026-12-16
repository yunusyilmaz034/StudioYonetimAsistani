import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// FAZ AG-1/AG-2 — ASİSTAN KANALINI AÇ (owner, 2026-12-16: "AG-1 ve AG-2'ye başla").
//   pnpm tsx tools/migration/agent-channel-retro-2026-12-16.ts [--apply]
// `settings/agentChannel` yoksa /agent/retro/llms.txt ve /agent/retro/mcp 404 döner, /uyelik JSON-LD basmaz.
// Kapatmak: enabled:false (deploy yok; en geç 1 dk önbellek).
const VALUE = {
  enabled: true,
  summary:
    'Kadınlara özel Reformer Pilates, Mat Pilates, Hamile Pilates ve Fitness stüdyosu. Fitness salonu çalışma saatlerinde rezervasyonsuz kullanılır; Reformer Pilates grup dersleri rezervasyonludur.',
  audience: 'women',
  siteUrl: 'https://pilatesfitnessbyisil.com',
}
async function main(): Promise<void> {
  initializeApp({ projectId: 'studio-yonetim-prod' })
  const ref = getFirestore().doc('studios/retro/settings/agentChannel')
  console.log('şimdi :', JSON.stringify((await ref.get()).data() ?? null))
  console.log('olacak:', JSON.stringify(VALUE))
  if (!process.argv.includes('--apply')) return console.log('KURU — --apply ile yaz.')
  await ref.set(VALUE, { merge: true })
  console.log('YAZILDI.')
}
main().catch((e) => { console.error(e); process.exit(1) })
