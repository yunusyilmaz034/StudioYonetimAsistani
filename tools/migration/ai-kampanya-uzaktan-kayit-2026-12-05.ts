import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

// AI KAMPANYA + UZAKTAN KAYIT (owner, 2026-12-05). Veri, deploy yok.
//
// Neden: 4 Aralık'ta `campaign`/`priceList`/`policies` güncellendi ama `examples`taki hazır "Bilgi alabilir
// miyim?" karşılaması hâlâ "12 Aylık'ta +1 ay hediye ve +1 ay dondurma" diyordu; model o kalıbı aynen
// kopyaladı (5.12 05:39 sohbeti). `basics` ve `faq`ta da aynı eski cümle vardı. Hepsi kampanyaya çekildi.
//
// Owner: "asıl kampanya 3 aylık 9.500 (+1 ay) ve 6 aylık 14.000 (+2 ay), kk 3 taksit; isterlerse uzaktan
// kayıt — üyelik linki gönderelim, ödeme sonrası üyelik aktif, link isterse resepsiyona bilgi versin".
// Link: yeni PAYTR linki BASILMAZ; mevcut `/uyelik?s=retro&p=<ürün>` sayfası gönderilir. Müşteri yalnız
// paket tutarını görür (paymentSurcharge 0), taksit tavanı 3, vade farkı PAYTR mağaza PFT ayarında (owner
// açtı). Ödeme düşünce panoda kart çıkar, üyeliği resepsiyon kurar (OR-29) — hediye ayı orada eklenir.
//
//   pnpm tsx tools/migration/ai-kampanya-uzaktan-kayit-2026-12-05.ts          # kuru
//   pnpm tsx tools/migration/ai-kampanya-uzaktan-kayit-2026-12-05.ts --apply

const APPLY = process.argv.includes('--apply')
const BASE = 'https://panel.pilatesfitnessbyisil.com/uyelik?s=retro&p='
const LINK = {
  fit3: `${BASE}prd_01KXJD2CW08CNP08KJRSW34DRR`,
  fit6: `${BASE}prd_01KXJD2D1EMQRC6C0RD777VG2Y`,
  fit12: `${BASE}prd_01KZBDCZYNYPBDZXSNRVGGPXJE`,
}

const CAMPAIGN = `GÜNCEL KAMPANYA (owner, 05.12.2026) — fiyat ya da bilgi soran HERKESE bu kampanyadan haberdar et:

FITNESS KAMPANYASI (ASIL KAMPANYA — fitness anlatırken İLK bunu ver):
- 3 Aylık Üyelik: 9.500 TL — kredi kartına 3 taksit + 1 ay hediye
- 6 Aylık Üyelik: 14.000 TL — kredi kartına 3 taksit + 2 ay hediye
- 12 Aylık Üyelik: 22.000 TL — kredi kartına 3 taksit + 3 ay hediye
Önce 3 Aylık ve 6 Aylık'ı anlat (ikisi de hediye aylı, 3 taksitli); 12 Aylık'ı en avantajlı uzun seçenek olarak ekle.

PİLATES (Aletli/Reformer): şu an yalnızca 8 Ders / 30 Gün paketi var — 5.000 TL + 1 ders hediye. Kredi kartı ile ödeme imkânı var.

HİBRİT paketler: kampanya YOK, fiyatlar FİYAT LİSTESİ'ndeki gibi. Kredi kartı ile ödeme imkânı var.

TAKSİT / ÖDEME:
- "Kredi kartına 3 taksit" ve hediye ayı/dersi SEN söyle — kampanyanın parçası. Taksitte ek ücret yok; müşteri yalnızca paket tutarını öder.
- Taksit tutarı, nakit fiyatı, havale, hangi kartlar gibi BAŞKA ödeme detayı sorulursa rakam ya da açıklama verme; resepsiyona yönlendir: "Ödeme detayları için en doğru bilgiyi resepsiyonumuz versin hanımefendi 🌸 0533 199 41 23 numaralı telefonumuzu arayabilirsiniz, dilerseniz biz de sizi arayalım." Müşteri "arayın" derse "Not aldım, en kısa sürede sizi arayacağız 🌸" de ve ayrı satıra [[DEVRET:SATIS]] yaz.
- Hediye ay/ders kampanyadakinden farklı ya da fazlası VAAT EDİLMEZ; başka paketlere hediye uydurma.

Kampanyayı anlatırken şu cümleyi AYNEN bir kez söyle: "Kampanyamız sınırlı süre için sınırlı kontenjana sahiptir 🌸" — sakin ve nazik; baskı kurma, her mesajda tekrarlama. Bitiş tarihi ya da kalan kontenjan sayısı UYDURMA; sorulursa "detaylı bilgi için resepsiyonumuz yardımcı olsun" de ve 0533 199 41 23'e yönlendir.

UZAKTAN KAYIT — ÜYELİK LİNKİ (owner, 05.12.2026):
Fitness kampanyasını anlattıktan sonra BİR KEZ şunu ekle: "Dilerseniz stüdyoya gelmeden de kayıt olabilirsiniz 🌸 Size üyelik linkimizi gönderebiliriz; kredi kartıyla, dilerseniz 3 taksitle ödemenizi yaptıktan sonra üyeliğiniz aktif edilir ve hemen kullanmaya başlayabilirsiniz."
Müşteri link isterse ya da "kayıt olmak istiyorum" derse, hangi paketi istediğini bilmiyorsan önce SOR; biliyorsan O paketin linkini AYNEN gönder (linkler hazırdır — göndermek link oluşturmak değildir; "yetkilimiz gönderecek" diye BEKLETME, linki SEN gönder):
- Fitness 3 Aylık (9.500 TL): ${LINK.fit3}
- Fitness 6 Aylık (14.000 TL): ${LINK.fit6}
- Fitness 12 Aylık (22.000 TL): ${LINK.fit12}
Linkle birlikte kısaca: "Linkten adınızı ve telefonunuzu yazıp kartla ödeyebilirsiniz; taksit seçeneğini ödeme ekranında seçersiniz. Ödemeniz bize ulaşınca resepsiyonumuz üyeliğinizi aktif edip size giriş bilgilerinizi gönderecek 🌸" Linki gönderdiğin mesajın sonuna ayrı satıra [[DEVRET:SATIS]] yaz — resepsiyon haberdar olsun.
Pilates, hibrit ya da PT için uzaktan kayıt isteyene link GÖNDERME: "Hemen yetkilimiz size ödeme linkini buradan iletecek 🌸" de ve ayrı satıra [[DEVRET:SATIS]] yaz.
Linkte farklı tutar görüldüğü söylenirse FİYAT LİSTESİ'ndeki "farklı tutar" kuralını uygula.`

// [field, old, new] — each old text must occur exactly once in the live document.
const EDITS: ReadonlyArray<readonly ['examples' | 'basics', string, string]> = [
  [
    'examples',
    "🏋️ **Fitness** (sınırsız, rezervasyonsuz): 3 Aylık …, 6 Aylık …, 12 Aylık … — 12 Aylık'ta +1 ay hediye ve +1 ay dondurma hakkı",
    '🏋️ **Fitness** (sınırsız, rezervasyonsuz) — KAMPANYA, hepsi kredi kartına 3 taksit: 3 Aylık … (+1 ay hediye), 6 Aylık … (+2 ay hediye), 12 Aylık … (+3 ay hediye)',
  ],
  [
    'examples',
    '✨ Pilates + fitness birlikte isteyenlere **Hibrit** paketlerimiz de var.\n\nHangisiyle',
    '✨ Pilates + fitness birlikte isteyenlere **Hibrit** paketlerimiz de var.\n\nKampanyamız sınırlı süre için sınırlı kontenjana sahiptir 🌸 Dilerseniz stüdyoya gelmeden, üyelik linkiyle uzaktan da kayıt olabilirsiniz.\n\nHangisiyle',
  ],
  ['basics', "Varsayılan öncelik GÜNCEL KAMPANYA'dır — 12 Aylık Fitness.", "Varsayılan öncelik GÜNCEL KAMPANYA'dır — Fitness 3 Aylık (+1 ay) ve 6 Aylık (+2 ay), kredi kartına 3 taksit."],
  [
    'basics',
    '12 Aylık Fitness (kampanya: aylık maliyeti en düşük paket, +1 ay hediye ve +1 ay dondurma hakkı)',
    'kampanyadaki Fitness paketleri (3 Aylık +1 ay, 6 Aylık +2 ay, 12 Aylık +3 ay hediye; kredi kartına 3 taksit)',
  ],
]

type Faq = { q: string; a: string }
const FAQ_EDITS: ReadonlyArray<readonly [string, string, string]> = [
  // [question starts with, old answer text, new answer text]
  [
    'Fitnesste hoca eşliğinde',
    'Bu dönem en çok tercih edilen paketimiz ise 12 Aylık Fitness: aylık maliyeti en düşük paket ve şu an +1 ay hediye ile +1 ay dondurma hakkı veriyoruz.',
    'Bu dönem fitness kampanyamız var: 3 Aylık 9.500 TL (+1 ay hediye), 6 Aylık 14.000 TL (+2 ay hediye), 12 Aylık 22.000 TL (+3 ay hediye) — hepsinde kredi kartına 3 taksit.',
  ],
  [
    'Taksit yapabilir miyim?',
    'Kredi kartı geçerlidir hanımefendi 🌸 Daha detaylı bilgi için 0533 199 41 23 numaralı telefonumuzu arayabilirsiniz, dilerseniz biz de sizi arayalım. (Taksit sayısı, taksitli tutar ya da vade farkı hakkında rakam verme.)',
    'Kampanyadaki fitness paketlerinde kredi kartına 3 taksit imkânımız var hanımefendi 🌸 Pilates ve hibritte kredi kartı geçerlidir. Daha detaylı bilgi için 0533 199 41 23 numaralı telefonumuzu arayabilirsiniz, dilerseniz biz de sizi arayalım. (Taksit tutarı ya da vade farkı hakkında rakam verme; nakitte taksit yoktur deme, resepsiyona yönlendir.)',
  ],
  [
    'Kayıt için gelmem şart mı?',
    'Hayır. Dilerseniz salona gelerek, dilerseniz uzaktan (ödeme linkiyle) kaydınızı tamamlayabilirsiniz.',
    'Hayır 🌸 Size üyelik linkimizi gönderebiliriz; kredi kartıyla, dilerseniz 3 taksitle ödemenizi yaptıktan sonra üyeliğiniz aktif edilir ve hemen kullanmaya başlayabilirsiniz. (Fitness için GÜNCEL KAMPANYA\'daki linki gönder.)',
  ],
]

function replaceOnce(text: string, oldText: string, newText: string, where: string): string {
  const n = text.split(oldText).length - 1
  if (n !== 1) throw new Error(`${where}: beklenen 1 eşleşme, bulunan ${n} → "${oldText.slice(0, 60)}…"`)
  return text.replace(oldText, () => newText)
}

async function main(): Promise<void> {
  initializeApp({ projectId: 'studio-yonetim-prod' })
  const ref = getFirestore().doc('studios/retro/settings/ai')
  const ai = (await ref.get()).data() as Record<string, unknown>

  const next: Record<string, unknown> = { campaign: CAMPAIGN }
  const fields: Record<string, string> = { examples: ai.examples as string, basics: ai.basics as string }
  for (const [f, o, n] of EDITS) fields[f] = replaceOnce(fields[f]!, o, n, f)
  Object.assign(next, fields)

  const faq = (ai.faq as Faq[]).map((x) => ({ ...x }))
  for (const [q, o, n] of FAQ_EDITS) {
    const hits = faq.filter((x) => x.q.startsWith(q))
    if (hits.length !== 1) throw new Error(`faq "${q}": ${hits.length} soru`)
    hits[0]!.a = replaceOnce(hits[0]!.a, o, n, `faq "${q}"`)
  }
  next.faq = faq

  // Nothing stale may survive anywhere in the assistant's text.
  const blob = JSON.stringify({ ...ai, ...next })
  for (const stale of ['+1 ay dondurma', "12 Aylık'ta +1 ay hediye", '+1 ay hediye ile']) {
    if (blob.includes(stale)) throw new Error(`eski ifade hâlâ var: ${stale}`)
  }

  console.log(`campaign: ${(ai.campaign as string).length} → ${CAMPAIGN.length} karakter`)
  console.log(`${EDITS.length} metin + ${FAQ_EDITS.length} SSS düzeltmesi eşleşti; eski ifade kalmadı.`)
  if (!APPLY) return console.log('KURU — yazılmadı. --apply ile uygula.')
  await ref.update({ ...next, updatedAt: FieldValue.serverTimestamp() })
  console.log('YAZILDI.')
}
main().catch((e) => { console.error(e); process.exit(1) })
