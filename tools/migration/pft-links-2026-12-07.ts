import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// PEŞİN FİYATINA TAKSİT — LİNKLER (owner, 2026-12-07: "kk komisyonunu biz üstlenecez, müşteri yalnızca paket
// tutarını görecek"). `settings/paymentProvider.pftInstallments = 3` → panelin oluşturduğu her PAYTR linki
// (online satış /uyelik, Linkle tahsil et, üye uygulaması) `pft=3` taşır: 2 ve 3 taksitte vade farkını stüdyo öder.
// Kod okumadan önce (panel deploy'u) etkisizdir. Kapatmak: alanı 0 yap.
//   pnpm tsx tools/migration/pft-links-2026-12-07.ts [--apply]
async function main(): Promise<void> {
  initializeApp({ projectId: 'studio-yonetim-prod' })
  const ref = getFirestore().doc('studios/retro/settings/paymentProvider')
  const cur = (await ref.get()).data() ?? {}
  if (cur.provider !== 'paytr' || cur.active !== true) throw new Error('PAYTR aktif değil')
  console.log(`pftInstallments: ${cur.pftInstallments ?? '(yok)'} → 3`)
  if (!process.argv.includes('--apply')) return console.log('KURU — --apply ile yaz.')
  await ref.set({ pftInstallments: 3 }, { merge: true })
  console.log('YAZILDI.')
}
main().catch((e) => { console.error(e); process.exit(1) })
