import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// İZİN VERMEYENLER LİSTESİ — salt okuma ([[OR-144]], owner 2026-12-16: "sağlık ve kampanya izni vermeyenleri not et,
// 30 Ocak'a kadar izin vermezlerse silebiliriz"). Liste repoya YAZILMAZ (isim = kişisel veri); her çalıştırmada canlıdan
// hesaplanır. 31 Ocak 2027'de owner'la birlikte bakılır.
//   pnpm tsx tools/migration/tani-izin-vermeyenler.ts
// - SAĞLIK HAYIR → o üyenin ölçüm / gelişim fotoğrafı / kalori verisi silinmeye ADAY (üyelik kaydı değil).
// - KAMPANYA HAYIR → silinecek bir şey yok; yalnız kampanya iletisi gitmez (bilgilendirme mesajları sürer).
const ms = (v: unknown) => (v && typeof v === 'object' && 'toMillis' in v ? (v as { toMillis(): number }).toMillis() : Number(v ?? 0))
async function main(): Promise<void> {
  initializeApp({ projectId: 'studio-yonetim-prod' })
  const s = getFirestore().doc('studios/retro')
  const members = (await s.collection('members').where('status', '==', 'active').get()).docs
  const saglik: string[] = []
  const kampanya: string[] = []
  for (const d of members) {
    const c = d.get('consent') as { health?: { granted?: boolean }; campaign?: { granted?: boolean }; at?: unknown } | undefined
    if (!c) continue
    const gun = new Date(ms(c.at)).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul' })
    if (c.health?.granted === false) saglik.push(`${d.get('fullName')} · ${gun} · ${d.id}`)
    if (c.campaign?.granted === false) kampanya.push(`${d.get('fullName')} · ${gun} · ${d.id}`)
  }
  console.log(`SAĞLIK İZNİ HAYIR (${saglik.length}) — verisi silinmeye aday:`)
  saglik.sort().forEach((x) => console.log(`  ${x}`))
  console.log(`\nKAMPANYA İZNİ HAYIR (${kampanya.length}) — yalnız kampanya iletisi gitmez:`)
  kampanya.sort().forEach((x) => console.log(`  ${x}`))
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
