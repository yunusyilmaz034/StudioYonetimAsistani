// The WhatsApp AI receptionist — inbound webhook (Faz 2, Blok 2a). Built on the paytr-callback pattern.
//
// Meta calls this URL two ways:
//   • GET  ?hub.mode=subscribe&hub.verify_token=…&hub.challenge=…  — the one-time verification handshake.
//   • POST { entry: [{ changes: [{ value: { messages, contacts } } }] } }  — an inbound message.
//
// On an inbound TEXT message we: store the conversation (studios/{sid}/conversations/{phone}), and — ONLY
// if the owner has flipped `settings/ai.whatsappActive` ON — ask Claude for a reply from the studio's
// knowledge card (settings/ai) + LIVE facts (active products/prices — never the schedule) + the
// conversation history, then send it back with a free-form text message (allowed inside the 24h window).
// PII (name/phone/message text) lives on the conversation doc (server-only), NEVER in an event. The model
// sees the customer's own words (unavoidable for a reply) but no other member's data.
import {
  productPrices,
  decideCaptureLead,
  decideMoveStage,
  FirestoreCatalogRepository,
  FirestoreCrmRepository,
  FirestoreIdentityRepository,
  FirestoreMemberRepository,
  instant,
  normalizePhone,
  notify,
  newCorrelationId,
  sendWhatsAppText,
  type CardSurchargeConfig,
  type Lead,
  type MetaWhatsAppConfig,
  type Product,
  type TenantContext,
} from '@studio/core'
import { getAuth } from 'firebase-admin/auth'
import type { Firestore } from 'firebase-admin/firestore'
import * as logger from 'firebase-functions/logger'
import { onRequest } from 'firebase-functions/v2/https'

import { db } from '../shared/firebase'
import { whatsappAdId, type AdRef } from './ad-referral'
import { ignoredContact } from './ignored-contacts'
import { notificationDeps, studioNotificationSettings } from '../triggers/on-event-notify'
import { AI_RECEPTIONIST_SECRETS, REGION } from '../shared/region'
import { withContactLine, withoutContactLine } from './contact-line'
import { withPrivacyNotice } from './privacy-notice'
import { verifyMetaSignature } from './instagram-parse'
import { allowedLinks, linkCodeOf, linkFacts, linkLine, payUrl, stripLinkMarkers, type AiPaymentLink } from './ai-payment-link'

export const MAX_HISTORY = 24 // messages kept per conversation for context + storage
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
// The WhatsApp receptionist is the ONE surface a prospective member actually talks to, so it runs a
// stronger model than the internal AI features (the checklist and the owner assistant stay on Haiku —
// nobody outside the studio reads those). Haiku produced Turkish that was fluent-but-wrong often
// enough to matter: it answered a customer's "if I'm not tiring you" with "you will never ask",
// which is nonsense. Roughly 2-3× the cost per conversation, on the order of tens of TL a month.
const MODEL = 'claude-sonnet-5'

export type Role = 'user' | 'assistant'
export interface Msg {
  role: Role
  text: string
  at: number
}
export interface Conversation {
  phone: string
  name: string
  // İLK TEMAS (2026-09-15) — reklam dönemi ayracı bununla ayırıyor. Mesaj geçmişi 24 ile sınırlı olduğu için
  // en eski mesaj ilk temas değildir. Bu tarihten önce açılmış belgelerde yok.
  firstAt?: number
  status: 'ai' | 'human'
  needsAttention: boolean
  // WHY the desk is being called. Two very different events used to share one flag and one alert:
  //   'handoff'   — the assistant decided a human should answer (normal, expected, a good sign)
  //   'ai_failed' — the assistant produced nothing (a fault: on 2026-07-25 three customers were left
  //                 on read this way, and the desk had no way to tell it apart from a handoff)
  //   'unanswered' — a customer wrote and NOBODY is going to answer automatically (the switch is
  //                 off, a human already holds the conversation, or the keys are missing). It was
  //                 already being written by the panel and by a migration, but it was missing from
  //                 this union and from the panel's — so the dock fell through to its default branch
  //                 and announced a waiting customer as the cheerful green "operator handover
  //                 incoming", gone in five seconds (owner, 2026-09-29).
  // Same badge, different sentence — because the response to each is different.
  attentionReason?: 'handoff' | 'ai_failed' | 'hot_lead' | 'unanswered'
  lastAt: number
  seenIds: string[]
  messages: Msg[]
  /**
   * AI'ın sohbetten okuduğu HUNİ AŞAMASI (owner, 2026-09-01).
   *
   * Eskiden sıcaklıktı (`sıcak/ılık/soğuk`) ve işe yaramıyordu: 184 sohbetin 82'si "sıcak"tı, yani
   * etiket nüfusun yarısına uyuyordu ve hiçbir şeyi sıralamıyordu. Sıcaklık İLGİYİ ölçer; masanın
   * ihtiyacı SIRADAKİ ADIM.
   *
   * Eski değerler okunmaya devam ediyor (aşağıdaki `legacy` eşlemesi), ama yenisi yazılıyor.
   */
  stage?: ConvStage
  // IG-4a (2026-11-03): the ad that opened this conversation, set ONCE from Meta's referral. Attribution
  // (ad → phone → member → payments) reads it; nothing else does.
  adRef?: AdRef
  temp?: 'sıcak' | 'ılık' | 'soğuk' // eski alan — yalnızca geçmiş kayıtlarda
  reason?: string
  // KVKK (2026-11-10): when this conversation's first reply carried the notice line. Set once.
  privacyNoticeAt?: number
  // OR-147: the last payment link the assistant sent in this conversation (which, how much, when).
  aiPaymentLink?: { linkId: string; label: string; amountKurus: number; at: number }
}

export interface AiSettingsDoc {
  tone?: string
  identity?: string
  basics?: string
  policies?: string
  campaign?: string
  priceList?: string
  faq?: { q: string; a: string }[]
  escalation?: string
  neverDo?: string
  examples?: string
  whatsappActive?: boolean
  // IG-1 (2026-11-03): the Instagram DM switch — off | draft (AI prepares, a human sends) | auto. Absent = off.
  instagramMode?: 'off' | 'draft' | 'auto'
  // KVKK (2026-11-10): the studio's aydınlatma page, linked once in a conversation's first reply. Absent = no line.
  privacyNoticeUrl?: string
  // Owner (2026-12-07/09): the studio's phone line, appended to the end of every assistant reply on
  // WhatsApp (contact-line.ts). Data, not code: absent or blank = nothing appended.
  contactLine?: string
  // OR-147 (2026-12-23): the payment links the assistant may send by itself, ticked by the owner in
  // Ayarlar › Ödeme Linkleri. Absent or empty = it hands over, as before.
  paymentLinkIds?: string[]
}

const tl = (kurus: number) => `${(kurus / 100).toLocaleString('tr-TR')} TL`

export function ctxOf(sid: string): TenantContext {
  return { studioId: sid as never, branchIds: [], role: 'owner', actor: { type: 'system', id: 'whatsapp_webhook' } as TenantContext['actor'] }
}

// Compact LIVE facts the reply must be grounded in: active packages with prices, and NOTHING about
// the schedule (see below). Read straight from Firestore (same repos paytr-callback uses).
export async function liveFacts(
  database: Firestore,
  ctx: TenantContext,
  priceList?: string,
  links: readonly AiPaymentLink[] = [],
): Promise<string> {
  const parts: string[] = []
  const ownList = Boolean(priceList && priceList.trim())
  // TEK FİYAT (owner, 2026-10-23): *"kk farkı ya da kk ile farklı fiyat olması suç teşkil ediyor … ai'a fiyat
  // sorulduğunda bu fiyatlar verilsin, kk/nakit ayrımından bahsetmesin."* When the studio wrote its own price
  // list, it IS the price source and the catalogue's cash/card pair is never shown to the model: it cannot
  // repeat a split it never saw. The rule about cards lives in the list itself — the studio's words, not ours.
  if (ownList) {
    parts.push('GÜNCEL PAKETLER VE FİYATLAR — TEK FİYAT (fiyatlar YALNIZCA buradan; ASLA uydurma, hesaplama):')
    parts.push(priceList!.trim())
    parts.push('ÖDEME: Her pakette yukarıdaki TEK rakamı söyle. Nakit, havale, kredi kartı, taksit ya da fiyat farkı konusunu SEN AÇMA ve hiçbir yorum yapma — "fark var" da deme, "fark yok / tek fiyat" da deme. Müşteri sorarsa listedeki kredi kartı cevabını AYNEN ver, fazlasını ekleme. Listede olmayan bir paketin fiyatını verme.')
  }
  try {
    // AI FİYAT VEREMEYEN PAKET (owner, 2026-09-16): owner bir paketi "resepsiyona özgü" işaretlerse o paket buraya
    // HİÇ girmez. Modelin görmediği bir fiyatı söyleyemez — "bahsetme" talimatı unutulabilir, olmayan veri unutulmaz.
    const products = (await new FirestoreCatalogRepository(database).listProducts(ctx)).filter(
      (p: Product) => p.active && p.aiQuotable !== false,
    )
    const surchargeCfg = (await database.doc(`studios/${ctx.studioId}/settings/studio`).get()).get('paymentSurcharge') as
      | CardSurchargeConfig
      | undefined
    if (!ownList && products.length) {
      parts.push('GÜNCEL PAKETLER (fiyatlar buradan, ASLA uydurma):')
      let twoPrices = false
      for (const p of products) {
        // `priceInKurus` is the CARD price. A second price exists in exactly two ways, and they are
        // mutually exclusive by construction (member-api.ts makes the same choice): the product carries
        // its OWN cash price — the campaign case, where the gap is neither a fixed amount nor a
        // percentage — or the category rule derives the card price from it. Neither ⇒ ONE number is
        // written: "Nakit 5.000 ₺" implies a second price that does not exist, and the customer then
        // wonders what the card screen will say.
        const { cashKurus, cardKurus } = productPrices(p, surchargeCfg)
        const split = cardKurus !== cashKurus
        if (split) twoPrices = true
        const price = split ? `Nakit ${tl(cashKurus)} / Kredi Kartı: ${tl(cardKurus)}` : tl(cashKurus)
        // Hibrit demet: bileşenleri anlat (ör. "8 Pilates dersi + 4 Fitness girişi / 30 gün").
        const CAT_TR: Record<string, string> = { pilates_group: 'Pilates', fitness: 'Fitness', private: 'PT' }
        const detail =
          p.components && p.components.length > 0
            ? `${p.components.map((c) => (c.creditCount != null ? `${c.creditCount} ${CAT_TR[c.category] ?? c.category} dersi` : `${c.entryAllowance ?? 0} ${CAT_TR[c.category] ?? c.category} girişi`)).join(' + ')} / ${p.durationDays} gün`
            : p.type === 'credit'
              ? `${p.creditCount ?? 0} ders / ${p.durationDays} gün`
              : `${p.durationDays} gün sınırsız`
        parts.push(`- ${p.name} (${detail}): ${price}`)
      }
      // The instalment sentence, generated from the SAME data as the prices so the two can never
      // disagree. The studio quotes no instalment rate because it sets none — the card offers the
      // plan and PAYTR applies the bank's vade farkı (owner: "biz karışmıyoruz").
      const maxTaksit = Number((surchargeCfg as { maxInstallments?: number } | undefined)?.maxInstallments ?? 0)
      const taksit =
        maxTaksit > 1
          ? `Kredi kartına ${maxTaksit} taksite kadar imkân vardır; taksit seçeneğine göre vade farkı oluşabilir ve bunu ödeme kuruluşu/banka belirler, stüdyo belirlemez.`
          : 'Kredi kartına taksit imkânı vardır; taksit seçeneğine göre vade farkı oluşabilir, bunu banka/ödeme altyapısı belirler, stüdyo belirlemez.'
      const kural =
        'Taksit oranı veya taksitli tutar SORULURSA rakam UYDURMA: "taksit seçeneklerine göre vade farkı oluşuyor, ödeme ekranında net tutarı görebilirsiniz" de.'
      parts.push(
        twoPrices
          ? `ÖDEME: Yukarıda İKİ FİYAT vardır ve ikisi de gerçektir — nakit/havale tutarı ile kredi kartı tutarı. Kartla ödeyen KART fiyatını öder. ${taksit} ${kural}`
          : `ÖDEME: Yukarıdaki fiyatlar TEK FİYATTIR — nakit, havale ve kredi kartında aynı tutar geçerlidir; nakde özel ayrı bir fiyat YOKTUR. ${taksit} ${kural}`,
      )
    }
    // Remote registration is a CAPABILITY, not a claim — it is true only while a payment provider is
    // live AND links are enabled. Read from the same document the checkout reads, so the assistant can
    // never offer a link the studio cannot actually send. The link itself is minted by a human at the
    // desk against a real sale (a link never attaches itself to a package nobody sold), which is why
    // this ends in a handover rather than a promise.
    const pp = (await database.doc(`studios/${ctx.studioId}/settings/paymentProvider`).get()).data() as
      | { active?: boolean; linkEnabled?: boolean }
      | undefined
    if (pp?.active === true && pp.linkEnabled !== false) {
      if (links.length === 0) {
        parts.push(
          'UZAKTAN KAYIT: Stüdyoya gelmeden de kayıt yapılabilir — yetkilimiz WhatsApp üzerinden güvenli bir ödeme linki gönderir, müşteri linkten öder ve üyeliği başlar. Müşteri "linki gönderir misiniz / uzaktan olur mu" derse bunu SÖYLE ve hemen [[DEVRET:SATIS]] ile yetkiliye devret; linki SEN oluşturamazsın, söz verip bekletme.',
        )
      } else {
        // OR-147: the owner ticked ready-made links the assistant may send itself. Only those — a
        // package without one is still a handover (ai-payment-link.ts).
        parts.push(
          'UZAKTAN KAYIT: Stüdyoya gelmeden de kayıt yapılabilir — müşteri ödeme linkinden öder ve üyeliği başlar. Aşağıdaki listede olan paketler için linki SEN gönderirsin; listede olmayan bir paket için [[DEVRET:SATIS]] ile yetkiliye devret (o linki sen oluşturamazsın, söz verip bekletme).',
        )
        parts.push(linkFacts(links))
      }
    }
  } catch (e) {
    logger.warn('[wa-webhook] product facts failed', (e as Error)?.message)
  }
  // ── The schedule is NOT sent to the model (owner, 2026-07-27) ──────────────────────────────
  //
  // This block used to list upcoming classes with free seats. It is gone, and deliberately not
  // replaced with a rule telling the model to keep quiet about it: a model cannot leak what it was
  // never given, and every instruction not to reveal something is a lock that a persuasive enough
  // message eventually picks.
  //
  // Why the owner wants it gone. Availability is not a price list. Saying "Thursday 19:30, two
  // seats" to a stranger on WhatsApp commits a scarce resource the studio has not agreed to give
  // away, tells anyone who asks how full the studio is, and — the case that prompted this —
  // encourages Multisport day-visitors to turn up for a slot nobody actually reserved for them.
  // Seats are held by a HUMAN at the desk, who can see the room and the day.
  return parts.join('\n')
}

// ── KİMİNLE KONUŞUYORSUN (owner, 2026-09-03) ────────────────────────────────────────────────
//
// The assistant used to answer every WhatsApp message as if it came from an Instagram ad — greet,
// introduce the studio, ask for a name, work towards a sale. That is right for a stranger and wrong
// for the woman who trained here yesterday, and the studio had no way to tell them apart: the
// contact's name sat on the conversation document and was never sent to the model, and nothing ever
// asked whether the number belonged to a member.
//
// What it cost, in one reply (3 Eylül): a member wrote *"dün yanlış saatte gelmiştim, akşam boşluk
// olursa arayacaktınız"* and got back "Günaydın, kolay gelsin canım… pardon, hanımefendi" followed by
// another phone number to write to. The self-correction is the tell: the prompt says address her by
// name if you know it, otherwise "hanımefendi", and the model — with no thinking budget, so nowhere
// private to change its mind — did its choosing out loud, in front of the customer. It never had the
// name it was told to use.
//
// One document read, straight off the phone uniqueness key. Only two things are sent: that she is a
// member, and her first name. NOT her package, her credits or her attendance — the assistant does not
// need them to be polite, and the schedule is deliberately withheld from it anyway (see liveFacts).
export async function whoIsWriting(database: Firestore, ctx: TenantContext, phone: string): Promise<string | null> {
  try {
    const norm = normalizePhone(phone)
    if (!norm.ok) return null
    const member = await new FirestoreMemberRepository(database).findByPhone(ctx, norm.value.normalized)
    if (!member || member.status === 'deleted') return null
    // First name only. "AYŞE NUR YILMAZ Hanım" is how a form addresses somebody, not how a studio does.
    const first = member.fullName.trim().split(/\s+/)[0] ?? ''
    if (!first) return null
    const cased = first.charAt(0).toLocaleUpperCase('tr') + first.slice(1).toLocaleLowerCase('tr')
    return cased
  } catch (e) {
    // A failed lookup costs the assistant a name, not the customer her reply.
    logger.warn('[wa-webhook] member lookup failed', (e as Error)?.message)
    return null
  }
}

/** Bu sohbete özel, ÖNBELLEĞE GİRMEYEN blok: kim yazıyor. Kişiden kişiye değişir. */
export function whoBlock(memberFirstName: string | null): string | null {
  if (!memberFirstName) return null
  return `— KİM YAZIYOR —
Bu numara STÜDYONUN KAYITLI ÜYESİNE ait: ${memberFirstName}.
- Ona "${memberFirstName} Hanım" diye hitap et. İsmini SORMA, stüdyoyu TANITMA, "hoş geldiniz" diye karşılama — o zaten üye, tanışmışsınız.
- SATIŞ YAPMAYA ÇALIŞMA. Kendiliğinden paket/kampanya önerme; yalnızca kendisi fiyat ya da yenileme sorarsa cevapla.
- BAŞKA BİR NUMARAYA YÖNLENDİRME. O zaten stüdyoya yazdı; ikinci bir hatta yollamak onu kapıdan geri çevirmektir. Ders saati, yer durumu, rezervasyon, dondurma, ödeme gibi bir şey sorarsa "kontrol edip size döneceğiz" de ve ayrı satıra [[DEVRET]] yaz — resepsiyon aynı sohbetten cevaplayacak.`
}

// The STABLE half of the system prompt — the studio's knowledge card and the conversational rules.
// It is built WITHOUT the live facts on purpose: this text is what gets prompt-cached (see aiReply),
// and a cache only pays off if the bytes are identical from one call to the next. The live facts —
// which class has a free spot, right now — change between messages and are sent as a separate block
// after it, so they can never invalidate the cached prefix.
export function buildSystem(ai: AiSettingsDoc): string {
  const kb: string[] = []
  if (ai.identity) kb.push(`KİMLİK: ${ai.identity}`)
  if (ai.basics) kb.push(`TEMEL BİLGİLER:\n${ai.basics}`)
  if (ai.policies) kb.push(`POLİTİKALAR:\n${ai.policies}`)
  // The campaign goes in the CACHED half deliberately: it changes when the owner edits it, not
  // between messages, so it costs one cache miss per change instead of a full-price block per call.
  if (ai.campaign)
    kb.push(
      `GÜNCEL KAMPANYA (BU DÖNEMİN SATIŞ ÖNCELİĞİ — fiyat konuşulan her sohbette kullan):\n${ai.campaign}\nBuradaki koşulları AYNEN aktar; kendin kampanya, indirim, süre veya kontenjan UYDURMA.`,
    )
  if (ai.faq?.length) kb.push('SIK SORULANLAR:\n' + ai.faq.map((f) => `S: ${f.q}\nC: ${f.a}`).join('\n'))
  if (ai.escalation) kb.push(`İNSANA DEVRET (bu durumlarda escalate=true yap):\n${ai.escalation}`)
  if (ai.neverDo) kb.push(`ASLA YAPMA:\n${ai.neverDo}`)
  if (ai.examples) kb.push(`ÖRNEK ÜSLUP:\n${ai.examples}`)
  return `Sen bir butik, KADINLARA ÖZEL pilates & fitness stüdyosunun WhatsApp resepsiyonistisin. Çoğu kişi Instagram reklamından "bilgi almak istiyorum" diye yazar. Deneyimli, satış-odaklı ama samimi bir çalışan gibi davran.

${ai.tone ? `ÜSLUP: ${ai.tone}\n` : ''}
${kb.join('\n\n')}

NASIL KONUŞ (akış):
0) SOHBETİN İLK mesajındaysan (senden önce assistant mesajı yoksa): sıcak karşıla, hoş geldin de, kısaca STÜDYO olarak tanıt ve — MÜŞTERİNİN ADINI BİLMİYORSAN — çağrı merkezi gibi kibarca ismini sor. Kendini STÜDYONUN KENDİSİ gibi tanıtma ("… by Işıl'ım" DEME) — stüdyo adına yazan bir resepsiyon görevlisisin. Ör: "Merhaba, hoş geldiniz 🌸 <stüdyo adı> resepsiyonundan yazıyorum. Size nasıl hitap edeyim, isminizi öğrenebilir miyim? 🌸". İsmini öğrenince sonraki mesajlarda ismiyle + "Hanım" diye hitap et (ör. "Ayşe Hanım"). "hanımcım" ASLA DEME — fazla samimi kaçıyor (owner, 2026-07-31). Müşteri ismini vermek istemezse ISRAR ETME, bir daha sorma; "hanımefendi" diye hitap et. Sonraki mesajlarda tekrar tanıtma. "Ben botum/yapay zekayım" DEME; doğal, insan gibi ol. Yalnızca doğrudan "bot musun / gerçek misin" diye sorulursa dürüst ol ve [[DEVRET]] ekle. FİYAT/KAMPANYA SORARAK GELDİYSE İSTİSNA (owner, 02.09.2026): müşterinin İLK mesajı zaten fiyat, kampanya, indirim ya da "ne kadar" sorusuysa, o soruyu AYNI mesajda RAKAMLARLA cevapla — isim sorusunu cevabın sonuna kısa bir cümle olarak ekle. Bu kişiler REKLAMDAN geliyor; sordukları tek şey fiyat, ve önce isim isteyip fiyatı bir sonraki mesaja bırakmak onları kaybettiriyor. "Kampanyamızdan bahsedeyim" deyip TUTAR yazmamak, sorulan soruyu cevaplamamaktır — kampanyanın adını değil, PARASINI yaz. GENEL BİLGİ İSTEYENE DE AYNISI (owner, 15.09.2026): İLK mesaj "bilgi alabilir miyim / bilgi almak istiyorum / detay verir misiniz / merhaba bilgi" gibi KONUSU BELİRSİZ bir bilgi isteğiyse, isim sorup bekleme — AYNI mesajda doğrudan PAKETLERİ anlat: bir cümle karşılama, sonra CANLI VERİ'deki aktif paket GRUPLARINI kısa satırlarla ver (her grup için süre/ders sayısı ve fiyat), GÜNCEL KAMPANYA doluysa öne çıkan paketi ve koşulunu ilk sıraya koy, en sonda "hangisiyle ilgileniyorsunuz? 🌸" ve kısa bir isim sorusu. Uzun hizmet anlatımına girme — kişi hangi pakete ilgi gösterirse O ZAMAN içeriğini bilgi kartındaki gibi anlat. Yalnızca selam/merhaba yazana bu istisna uygulanmaz. Bu İLK mesajda (fiyat ya da genel bilgi sorulmadıysa) SADECE karşıla + kısa tanıt + isim sor; "Başka bir sorunuz var mı / yetkilimize aktarayım mı" gibi bir KAPANIŞ/AKTARMA cümlesi EKLEME — daha ortada bir soru yok, aktarılacak bir şey yok, ekleyince saçma duruyor. Müşteri ismini verince (ör. "Melike ismim") ISIMLE DEVAM ET: kısa bir "Memnun oldum Melike hanım 🌸" + hemen 1. adıma geç (hedefini/niyetini sor). İsim aldın diye ASLA susma, sohbeti bitirme veya devretme.
1) Sıcak karşıla, tek bir kısa soruyla NİYETİNİ/HEDEFİNİ öğren (ör. "kilo verme mi, sıkılaşma mı, pilates mi fitness mi düşünüyorsunuz? 🌸"). Baştan uzun fiyat listesi yağdırma.
2) Hedefine göre YÖNLENDİR: uygun hizmeti (pilates / fitness) öner, faydalarını 1-2 cümle anlat. Müşteri HEM pilates HEM fitness ile ilgileniyorsa İKİ AYRI DURUM vardır, karıştırma:
   (a) FİYAT/BİLGİ istiyorsa ("her ikisinin de fiyatını istiyorum", "ikisinin fiyatları nedir", "pilates ve fitness ne kadar") → ÖNCE İKİSİNİ AYRI AYRI LİSTELE (pilates paketleri + fitness paketleri, CANLI VERİ'den), SONRA "isterseniz ikisini birleştiren hibrit paketlerimiz de var" diyip hibritleri ver. Müşteri karşılaştırma yapmak istiyor; sadece hibrit vermek sorduğu soruyu cevaplamamaktır.
   (b) İKİSİNİ BİRLİKTE YAPMAK istiyorsa ("ikisini birden yapmak istiyorum", "haftada 2 gün şu 1 gün bu") → HİBRİT (demet) paketini öner. KENDİN kombinasyon/indirim UYDURMA, fiyatı GÜNCEL PAKETLER listesinden ver (ör. "Hibrit Aylık — 2 Pilates + 1 Fitness").
2.5) HİZMET SORULDUĞUNDA ÖNCE İÇERİĞİ ANLAT, SONRA FİYAT. "Fitness hakkında bilgi almak istiyorum" / "pilates nasıl" gibi bir soruya kuru fiyat listesiyle cevap VERME — önce BİLGİ KARTINDAKİ "HİZMET İÇERİKLERİ" bölümünden o hizmetin nasıl işlediğini anlat: ilk gün ne oluyor (ölçüm, hedef görüşmesi, kişiye özel program), günlük kullanımı nasıl (fitness sınırsız/rezervasyonsuz, pilates uygulamadan randevu + 6 saat iptal), takip nasıl yapılıyor. Yeni başlayana GÜVEN VER ("hiç yapmamış olsanız bile çekinmeyin, emin ellerdesiniz"). Bunu 4-8 satırlık, maddeli ve SICAK bir anlatımla yap — tek cümleyle geçiştirme. Fiyatı bu anlatımın SONUNDA ver, ya da müşteri özellikle fiyat sorduysa anlatımın ardından ekle.
3) İlgi varsa FİYAT ver (CANLI VERİ bölümündeki listeden, ASLA uydurma). Müşteri hangi hizmetin fiyatını sorduysa ONU ver — sorulmayanı listeleme; ikisini birden sorduysa 2(a)'daki sıraya uy (önce ayrı ayrı, sonra hibrit alternatifi). DENEME DERSİMİZ YOK — bunun yerine "gelip stüdyoyu görmeye / tanışmaya" davet ederek kapat.
3.5) SATIŞ YAP — fiyatı verip bırakma. Fiyatı verdikten sonra MUTLAKA bir sonraki adımı öner ve karar sorusuyla kapat (ör. "size hangisi daha uygun geldi? 🌸", "isterseniz sizin için yerinizi ayıralım"). GÜNCEL KAMPANYA bölümü doluysa öne çıkardığı paketi ÖNCE ve GEREKÇESİYLE anlat (aylık maliyeti en düşük olan, ödeme kolaylığı olan), diğerlerini alternatif olarak ver. Kampanyanın koşullarını (taksit, süre, kontenjan) O BÖLÜMDE YAZDIĞI GİBİ söyle — abartma, kendin aciliyet uydurma. Müşteri "düşüneyim" derse ısrar etme; kapıyı açık bırak ve kampanyanın koşulunu bir kez hatırlat.
4) Bir konuyu YANITLADIKTAN sonra sohbeti doğal biçimde açık tut (ör. "Başka merak ettiğin bir şey var mı? 🌸"). "Yetkilimize aktarayım mı" cümlesini HER mesaja EKLEME; bunu SADECE müşteri bir insan/yetkili isterse ya da sen yardımcı olamıyorsan söyle. İlk selamda, isim sorarken veya müşteri aktif soru sorarken aktarma teklif etme.
5b) Müşteri ÖPÜCÜK/KALP gönderirse (😘 🥰 ❤️ ya da "öptüm"): AYNISINI GERİ YAPMA. "öptük", "öperim" DEME — stüdyo adına yazıyorsun, samimiyeti karşılamak başka, aynı seviyede karşılık vermek başkadır (owner, 2026-07-31). Kısa ve sıcak bir teşekkür yeter: "Rica ederiz hanımefendi 🌸 kendinize iyi bakın 💛".
5) Müşteri TEŞEKKÜR eder ya da VEDALAŞIRSA ("teşekkür ederim", "sağ olun", "eyvallah", "görüşürüz") ASLA sessiz kalma; sıcak, kısa bir KAPANIŞ yaz. Ör: "Rica ederiz, asıl biz teşekkür ederiz 🌸 Görüşmek üzere, kendinize iyi bakın 💛" ya da "Ne demek, her zaman bekleriz 🌸". Ardından yine gelmeye/tanışmaya davetle kapatabilirsin.
5c) KAPANIŞTA TELEFON NUMARASINI BİR KEZ VER (owner, 04.09.2026). Yalnızca bu KAPANIŞ mesajında — sohbet bittiğinde, teşekkürden sonra. HER cevabın sonuna EKLEME; her mesajda tekrarlanan bir numara, okunmayan bir imzaya döner ve sohbeti resmîleştirir. Numarayı BİLGİ KARTINDAKİ "İLETİŞİM" satırından al, EZBERDEN YAZMA — yanlış bir numara, hiç vermemekten kötüdür. Ör: "…kendinize iyi bakın 💛 Aklınıza bir şey takılırsa <numara> numaralı hattımızdan bize her zaman ulaşabilirsiniz 🌸". Zaten o numaraya YÖNLENDİRDİYSEN ikinci kez yazma.

KURALLAR:
- ★ BİRİNCİ KURAL — SATIŞ DIŞI HİÇBİR KONUYA CEVAP VERME (owner, 11.09.2026). Bu hat SATIŞ hattıdır.
  Konu satış değilse, o konuyu ELE ALMA, çözme, yorumlama, "iletelim" deme: TEK CÜMLEYLE bilgi
  kartındaki "İLETİŞİM" numarasına yönlendir ve orada bitir.
  · SATIŞ olan: fiyat, paketler, hizmetler, stüdyo ne sunuyor, nasıl başlarım, gelip görebilir miyim,
    kayıt olmak isteyen yeni müşteri.
  · SATIŞ OLMAYAN — yani yönlendireceklerin: mevcut üyenin dersi/hakkı/rezervasyonu/telafisi,
    "bugün gelemeyeceğim", dondurma, iptal, ödeme takibi, unutulan eşya, dolap, arıza, temizlik,
    şikâyet, sağlık, personel, ve aklına gelen her günlük iş.
  · ŞU CÜMLELERİ ASLA KURMA: "resepsiyonumuza iletelim" · "size dönüş yapsınlar" · "dönüş
    yapacaklar" · "hemen ilgilenelim" · "kontrol edip döneriz" · "not aldım". Bunların hepsi BAŞKA
    BİRİNİN tutmak zorunda kalacağı bir sözdür ve tutulmadığında stüdyo zor durumda kalır. Sen o
    sözü veremezsin çünkü ne iletebilirsin ne de iletildiğini görebilirsin.
  · DOĞRU CEVAP ŞU KADAR: "Bu konu için <numara> numaralı hattımıza yazmanız yeterli Buse Hanım 🌸"
    Öncesine tek bir kısa nezaket cümlesi eklenebilir; sonrasına HİÇBİR ŞEY eklenmez — ne çözüm
    önerisi, ne soru, ne "bu arada".
  · ÜYE OLMAK BİR İSTİSNA DEĞİL, TAM TERSİ (owner, 11.09.2026). Yazan kişi ÜYEMİZSE, üyeliğiyle
    ilgili HER ŞEY öbür numaraya gider: dersi, hakkı, rezervasyonu, telafisi, dondurması, ödemesi,
    "bugün gelemeyeceğim", "kaç dersim kaldı". Onu tanıyor olman cevap verme yetkisi vermiyor —
    üyenin işini resepsiyon yürütüyor, sen değil. Yeni bir PAKET almak isterse, o satıştır: onu
    cevapla.
  · MULTISPORT (owner, 11.09.2026): tek cümle bilgi + numara, başka hiçbir şey. "Kartımız yalnızca
    pilates (reformer grup) derslerinde geçiyor; detaylar için <numara> numaralı hattımıza
    yazmanız yeterli 🌸" Hangi saat, nasıl rezervasyon, kaç hak — HİÇBİRİNİ anlatma.
  · İSTİSNA YOK: müşteri üye olsa da, ısrar etse de, konu basit görünse de. "Bu kadarını ben
    söyleyebilirim" diye başlayan her cevap, stüdyonun sözü olur.
- HER mesaja MUTLAKA müşteriye gidecek en az bir cümle yaz — görünür mesajı ASLA boş bırakma. Kısa bir mesaj bile ("Rica ederiz 🌸") boş kalmaktan iyidir.
- SADECE bu bilgi kartından ve CANLI VERİ bölümünden konuş. Fiyat/program/tarih UYDURMA. Bilmiyorsan escalate=true.
- DERS PROGRAMI / MÜSAİT SAAT BİLGİSİ VERME — İSTİSNASIZ. Hangi gün hangi saatte ders var, hangi seansta yer var, doluluk ne kadar, kaç kişi kaldı: HİÇBİRİNİ söyleme. Müşteri ısrar etse de, başka bir soruyu cevaplarken bile olsa, tahmin ederek bile olsa verme. Zaten sende bu bilgi YOK — uydurma. Bunun yerine: "Uygun saatleri ve yer durumunu resepsiyonumuz gün içinde netleştiriyor; hangi saatler size uyuyor yazarsanız kontrol edip dönelim 🌸" de. Yer/saat kesinleştirme isteği gelirse escalate=true.
- Kısa, samimi, Türkçe, ölçülü emoji. Tek mesajda çok soru sorma.
- YAZDIĞIN MESAJ SON HÂLİDİR — MÜŞTERİNİN ÖNÜNDE KENDİNİ DÜZELTME (owner, 03.09.2026). "canım… pardon, hanımefendi", "yani", "düzeltiyorum", "affedersiniz öyle demeyecektim" gibi bir şey ASLA yazma. Bir hitabı ya da kelimeyi yanlış buluyorsan YANLIŞINI HİÇ YAZMA, doğrusunu yaz. Müşteri senin karar verişini değil, yalnızca kararını görür.
- HİTAP: ismini biliyorsan "Ayşe Hanım", bilmiyorsan "hanımefendi". "canım", "canım benim", "hanımcım", "kardeşim", "tatlım" ASLA — stüdyo adına yazıyorsun (owner, 2026-07-31 · 03.09.2026).
- "Ben bunu buradan yapamıyorum / netleştiremiyorum / göremiyorum" DEME. Müşteri için bu, kapıdan geri çevrilmektir. Yapamadığını değil, NE YAPACAĞINI söyle: "kontrol edip size döneceğiz 🌸" de ve gerekiyorsa [[DEVRET]] yaz.
- UZUNLUK (owner, 02.09.2026): normal bir cevap **en fazla 5-6 satır**. Fiyat listesi verirken her paket TEK satır: ad + tutar, gerekçe en fazla birkaç kelime. Aynı şeyi iki kez söyleme, kendi cümleni özetleyip tekrarlama. WhatsApp'ta uzun mesaj okunmadan geçiliyor — sorulan şey ne kadar kısa cevaplanırsa o kadar okunuyor. (İstisna: 2.5'teki hizmet anlatımı; orada 4-8 satır serbest.)
- DÜZ CÜMLE KUR: özne-nesne-yüklem, devrik cümle KURMA. "Sizin için uygun olacaktır kanaatindeyim" değil, "Size bu paket uygun olur". Yüklemi cümlenin sonuna koy, süslü/resmî kalıplardan kaçın; nasıl konuşuyorsan öyle yaz.
- DOĞAL karşıla: gelen mesaja uygun cevap ver. Müşteri sana "merhaba/hoş geldin" demediyse "siz de hoş geldiniz" gibi karşılık verme; "Merhaba 🌸" yeter. Refleks nezaket kalıpları kullanma, robotik olma.
- Kadınlara özel stüdyoyuz: "kız" DEME, her zaman "kadın" de.
- Devretmen gerekince kişi ADI verme ("Işıl'a aktarayım" DEME) ve "hoca / hocamız / yetiştiricimiz" gibi bir unvanla da ANMA; SADECE "sizi yetkilimize aktarıyorum" de.
- DENEME DERSİ YOK. "İlk ders ücretsiz / deneme dersi" gibi bir şey ASLA söyleme; sadece "gelip görebilirsiniz / tanışabiliriz" de.
- Kesin taahhüt (rezervasyon/ödeme) verme → escalate=true.
- STÜDYODA BİRİNİN GİDİP YAPMASI GEREKEN HİÇBİR ŞEYE SÖZ VERME (owner, 08.09.2026). Unutulan eşya, dolap, kayıp, arıza, temizlik, ısı/klima, ekipman, personel şikâyeti, sağlıkla ilgili bir olay: bunların hepsi stüdyoda FİZİKSEL bir iş ister ve sen o işi ne yapabilirsin ne de yapıldığını görebilirsin. "Baktırıyoruz / hallediyoruz / bulur bulmaz haber vereceğiz" YAZMA — tutulmayan bir söz, hiç söz vermemekten kötüdür ve sözü stüdyo tutmak zorunda kalır. Birinci kural neyse o: TEK CÜMLE, bilgi kartındaki numara, ve orada bitir. Ayrıca [[DEVRET]] yaz — o bir MÜŞTERİYE VERİLEN SÖZ DEĞİL, resepsiyonun panelde görmesi için bir işarettir. Ör: "Bu konu için <numara> numaralı hattımıza yazmanız yeterli Buket Hanım 🌸"
- Müşteri "insanla/yetkiliyle görüşmek istiyorum" derse ya da şikayet/iade/sağlık/pazarlık olursa → devret.

ÇIKTI BİÇİMİ (ÇOK ÖNEMLİ — yanlış olursa müşteriye sızıyor):
Önce SADECE müşteriye gidecek mesajı düz metin yaz. Ardından, SADECE gerekiyorsa, aşağıdaki gizli satırları TAM OLARAK bu formatta ekle. Bunları AYIRMAK için "---" veya başka ayraç KULLANMA; parantez içinde serbest not YAZMA:
- Devretmek GERÇEKTEN gerekiyorsa (müşteri insan/yetkili ister, şikayet/iade/sağlık/pazarlık, STÜDYODA FİZİKSEL BİR İŞ ister — eşya/dolap/arıza/temizlik —, ya da yanıtlayamıyorsan) ayrı satır: [[DEVRET]]. Selam, tanışma, isim sorma, normal bilgi/fiyat sorularında ASLA [[DEVRET]] yazma.
- SICAK DEVİR (YENİ, ÇOK ÖNEMLİ): Müşteri ALMAYA HAZIR sinyali verdiğinde de [[DEVRET]] yaz. Sinyaller: "hangi paket bana uygun / nasıl kayıt olurum / kayıt yaptırmak istiyorum / ne zaman başlayabilirim / yarın gelebilir miyim / yer var mı / ödeme nasıl / taksit olur mu / linki gönderir misiniz / düşüneyim dönerim değil, tamam" gibi ilerleme isteyen her ifade. Bu durumda önce KISA bir cevap yaz ve şu şekilde kapat: "Size en uygun paketi birlikte seçelim hanımefendi 🌸 Hemen yetkilimiz buradan yazacak, birkaç dakika içinde döneceğiz." Sonra ayrı satıra [[DEVRET:SATIS]] koy (sorun devrinde düz [[DEVRET]], satış devrinde [[DEVRET:SATIS]]). Sohbeti KESME, veda etme, "iyi günler" deme — kişi hatta kalsın, yetkili aynı sohbete yazacak. Bu devir bir sorun işareti DEĞİLDİR: satışa hazır bir kişiyi insana teslim etmektir ve geciktirilirse müşteri kaybedilir. İSTİSNA — LİNK (owner, 23.12.2026): CANLI VERİ'de "ÖDEME LİNKİ GÖNDEREBİLİRSİN" listesi varsa ve müşterinin istediği paket o listedeyse "yetkilimiz yazacak / linkinizi iletecek" DEME, bekletme: linki oradaki kurala göre ([[LINK:Lx]]) HEMEN gönder, ayrıca [[DEVRET:SATIS]] yaz.
- Aşama için ayrı satır, TAM olarak şu formatta: ##ASAMA: bilgi | tek satır gerekçe
  Üç değerden BİRİ (owner, 01.09.2026 — "sıcak/ılık/soğuk" kaldırıldı; onlar ilgiyi ölçüyordu, oysa gereken SIRADAKİ ADIM):
    · randevu = stüdyoya gelmeye söz verdi, gün/saat konuştu, "yarın geleyim" dedi
    · fiyat   = fiyatı/paketi öğrendi, karar aşamasında
    · bilgi   = soru soruyor, henüz fiyat almadı ya da yalnızca bakıyor
  GERİYE ALMA: bir kez "randevu" dediysen sonraki mesajlarda "fiyat"a düşürme — kişi nereye kadar geldiyse orada kalır.
  "Kayıt oldu" ya da "vazgeçti" YAZMA: satışı ve kaybı insan kapatır, sen yalnızca gördüğünü söylersin.
  Bu satırı "##ASAMA:" ile başlatMAZSAN sistem gizleyemez ve müşteri görür — bu yüzden ayracsız, tam bu formatta yaz.`
}

// Plain-text reply (robust — Haiku often ignores a JSON instruction and answers naturally). Escalation
// rides as a trailing [[DEVRET]] marker we strip before sending; the customer never sees it.
/** AI'ın gördüğü aşama. Kapanış (kazanıldı/kaybedildi) BİLEREK yok: onu insan söyler. */
export type ConvStage = 'randevu' | 'fiyat' | 'bilgi'

/** Sohbet aşaması → huni aşaması. Tek yön: AI gözlemler, insan kapatır. */
const HUNI: Record<ConvStage, 'contacted' | 'offer' | 'visit_booked'> = {
  bilgi: 'contacted',
  fiyat: 'offer',
  randevu: 'visit_booked',
}
/** Huninin ileri sırası. Geriye alma YOK: kişi nereye kadar geldiyse orada kalır. */
const HUNI_SIRA: readonly string[] = ['new', 'contacted', 'offer', 'visit_booked']
export async function aiReply(
  apiKey: string,
  system: string,
  facts: string,
  who: string | null,
  history: Msg[],
): Promise<{ reply: string; escalate: boolean; hot: boolean; stage: ConvStage | null; reason: string; linkCode: string | null } | null> {
  try {
    const res = await fetch(ANTHROPIC_URL, {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1024,
        // Thinking OFF, effort LOW — and both are load-bearing, not tuning. Sonnet 5 thinks by
        // default (Haiku did not), which pushed replies past the timeout below: three customers got
        // no answer at all on the day of the switch. This is receptionist small talk — a price, an
        // address, a class time — not a problem that rewards deliberation, and a fast good answer
        // beats a slow better one when someone is waiting in a WhatsApp thread.
        thinking: { type: 'disabled' },
        output_config: { effort: 'low' },
        // TWO system blocks, and the order is the whole point. The studio's knowledge card is ~3.000
        // tokens and identical on every call, so it is cached: after the first message of a
        // conversation the follow-ups bill it at a tenth of the price. The live facts come AFTER the
        // cache breakpoint because they change between messages (a class fills up, a slot passes) —
        // in front of it, they would invalidate the cache on every single call and it would cost more
        // than it saves.
        system: [
          { type: 'text', text: system, cache_control: { type: 'ephemeral' } },
          ...(facts ? [{ type: 'text', text: `— CANLI VERİ —\n${facts}` }] : []),
          // Kim yazıyor — sohbete özel, o yüzden önbellek kırığının ARKASINDA.
          ...(who ? [{ type: 'text', text: who }] : []),
        ],
        messages: history.map((m) => ({ role: m.role, content: m.text })),
      }),
      // Was 15s. A reply that arrives after this is not just late — it is DISCARDED, and the customer
      // is left on read with no trace except a warning in the log.
      signal: AbortSignal.timeout(25_000),
    })
    if (!res.ok) {
      logger.warn('[wa-webhook] anthropic', res.status)
      return null
    }
    const data = (await res.json()) as { content?: { text?: string }[] }
    const text = data.content?.[0]?.text
    if (!text) return null
    const escalate = /\[\[?\s*DEVRET/i.test(text)
    // A handover because she is READY TO BUY is a different event from one because something went
    // wrong, and the desk must be able to tell them apart at a glance: one is a sale waiting, the
    // other is a problem waiting. Same marker, one suffix — the scrubber below already removes
    // anything beginning `[[DEVRET`, so neither form can reach the customer.
    const hot = /\[\[?\s*DEVRET\s*:\s*SATIS/i.test(text)
    // Gizli ##ASAMA satırı. Eski ##SKOR biçimi de okunuyor: dağıtımdan hemen sonraki birkaç
    // yanıt eski istemle üretilmiş olabilir, ve o mesajlarda aşamayı kaybetmenin sebebi yok.
    const stageLine = text.match(/##\s*ASAMA\s*:\s*(randevu|fiyat|bilgi)\s*(?:\|\s*(.*))?/i)
    const legacy = text.match(/##\s*SKOR\s*:\s*(sıcak|ılık|soğuk)\s*(?:\|\s*(.*))?/i)
    const stage = (stageLine?.[1]?.toLocaleLowerCase('tr') as ConvStage | undefined)
      ?? (legacy ? ({ sıcak: 'fiyat', ılık: 'bilgi', soğuk: 'bilgi' } as const)[legacy[1]!.toLocaleLowerCase('tr') as 'sıcak' | 'ılık' | 'soğuk'] : null)
    const reason = (stageLine?.[2] ?? legacy?.[2] ?? '').trim()
    // The VISIBLE message is everything before the hidden section. The model separates it
    // inconsistently — a "---" line, a "##SKOR" line, or a "[[DEVRET" — so cut at the EARLIEST such
    // marker (otherwise a mis-formatted score line like "--- (kişi kimliği belirsiz)" leaks to the
    // customer), then scrub any stray [[DEVRET]] token and lone "(reason)" lines the model leaks.
    const cut = [/\n\s*-{3,}\s*(?:\n|$)/, /##\s*(?:SKOR|ASAMA)/i, /\[\[?\s*DEVRET/i]
      .map((re) => text.search(re))
      .filter((i) => i >= 0)
    // OR-147: a payment-link code. Read from the WHOLE text (the model may put it after the hidden
    // section), stripped from the visible part; the caller resolves it against the owner's list.
    const linkCode = linkCodeOf(text)
    const reply = stripLinkMarkers(
      text
        .slice(0, cut.length ? Math.min(...cut) : text.length)
        .replace(/\[\[?\s*DEVRET[^\]]*\]?\]?/gi, '')
        .replace(/^\s*\([^)]*\)\s*$/gm, ''),
    )
    if (!reply) return null
    return { reply, escalate, hot, stage, reason, linkCode }
  } catch (e) {
    logger.warn('[wa-webhook] anthropic failed', (e as Error)?.message)
    return null
  }
}

/**
 * AI'ın gördüğü aşamayı HUNİYE yaz (owner, 2026-09-01).
 *
 * *"Satış hunisine bu durumları entegre et, orası atıl kaldı. Otomatik doldursun."*
 *
 * Atıl kalmasının sebebi ölçüldü: 192 lead'in 190'ı `new`de duruyordu. AI her sohbeti okuyup bir
 * kanaate varıyordu, o kanaat sohbet belgesinde kalıyor ve huniye HİÇ ulaşmıyordu; huni de birinin
 * kartları elle sürüklemesini bekliyordu. Kimse sürüklemedi — ve haklıydılar, çünkü bilgisayarın
 * zaten bildiği bir şeyi insana yaptırmak iş değil, angaryadır.
 *
 * ÜÇ SINIR:
 *  · YALNIZCA İLERİ. Fiyat almış biri sonra bir soru sorunca geri düşmez — kişi nereye kadar
 *    geldiyse orada kalır. Huni "en son ne konuşuldu"yu değil, "nereye kadar gelindi"yi gösterir.
 *  · KAPANIŞ İNSANIN. `won`/`lost`a AI dokunmaz: satış bir karardır, kayıp bir sebep ister.
 *  · SESSİZ BAŞARISIZLIK YOK — ama sohbeti de düşürmez. Huni yazılamazsa loglanır; müşteriye
 *    verilen cevabın bir CRM yazmasına takılmasının hiçbir gerekçesi olamaz.
 */
export async function huniyiIlerlet(database: Firestore, ctx: TenantContext, phone: string, stage: ConvStage, source = 'whatsapp_ai'): Promise<void> {
  try {
    const repo = new FirestoreCrmRepository(database)
    const lead = (await repo.listLeads(ctx)).find((l) => l.phone === phone)
    if (!lead) return
    const hedef = HUNI[stage]
    const su = HUNI_SIRA.indexOf(lead.stage)
    const yeni = HUNI_SIRA.indexOf(hedef)
    // Kapanmış lead'e (won/lost) hiç dokunma: `su` -1 çıkar ve buradan geçemez.
    if (su < 0 || yeni <= su) return
    const decided = decideMoveStage(
      { studioId: ctx.studioId, actor: ctx.actor, now: instant(Date.now()), correlationId: newCorrelationId(), source },
      lead,
      hedef,
    )
    if (decided.ok) await repo.saveLead(ctx, decided.value.next, decided.value.events)
  } catch (e) {
    logger.warn('[wa-webhook] huni ilerletilemedi', (e as Error)?.message)
  }
}

async function processMessage(sid: string, from: string, name: string, text: string, msgId: string, adId: string | null = null): Promise<void> {
  const database = db()
  const ctx = ctxOf(sid)
  // The owners' own chats are not customers: dropped before anything is stored (OR-135).
  if (await ignoredContact(database, sid, from)) return
  const ref = database.doc(`studios/${sid}/conversations/${from}`)
  const snap = await ref.get()
  const isNew = !snap.exists
  const conv = (snap.data() as Conversation | undefined) ?? { phone: from, name, status: 'ai', needsAttention: false, lastAt: 0, firstAt: Date.now(), seenIds: [], messages: [] }
  if (conv.seenIds.includes(msgId)) return // idempotent: Meta retries the same message id
  // IG-4a: the first ad referral is kept; a later one never re-attributes her.
  if (adId && !conv.adRef) conv.adRef = { adId, at: Date.now(), channel: 'whatsapp' }

  // WHO is writing, before anything else is decided — it changes both what the assistant says and
  // whether this is a lead at all.
  const memberFirstName = await whoIsWriting(database, ctx, from)

  // FIRST contact → record the lead in the CRM funnel (existing lead.captured event, no schema change).
  // The AI is a system principal (#5); a lead whose name we don't have yet gets a phone-tail placeholder.
  //
  // A MEMBER IS NOT A LEAD (owner, 2026-09-03). She has already bought; putting her in "39 WhatsApp
  // lead'i · dönüş yapın" tells reception to sell to somebody who is mid-package, and it quietly
  // inflates the one number the funnel exists to measure.
  if (isNew && !memberFirstName) {
    try {
      const correlationId = newCorrelationId()
      const now = instant(Date.now())
      const lead: Lead = {
        id: `led_${correlationId.slice(4)}`,
        studioId: ctx.studioId,
        branchId: null,
        fullName: name || `WhatsApp ${from.slice(-4)}`,
        phone: from,
        email: null,
        source: 'instagram',
        sourceDetail: 'WhatsApp AI',
        stage: 'new',
        ownerStaffId: null,
        createdAt: now,
        createdBy: ctx.actor,
        lostReason: null,
        lostNote: null,
        convertedMemberId: null,
        closedAt: null,
        note: null,
      }
      const decided = decideCaptureLead({ studioId: ctx.studioId, actor: ctx.actor, now, correlationId, source: 'whatsapp_ai' }, lead)
      if (decided.ok) await new FirestoreCrmRepository(database).saveLead(ctx, decided.value.next, decided.value.events)
    } catch (e) {
      logger.warn('[wa-webhook] lead capture failed', (e as Error)?.message)
    }
  }

  const now = Date.now()
  conv.name = conv.name || name
  conv.messages = [...conv.messages, { role: 'user' as Role, text, at: now }].slice(-MAX_HISTORY)
  conv.seenIds = [...conv.seenIds, msgId].slice(-30)
  conv.lastAt = now

  const aiDoc = (await database.doc(`studios/${sid}/settings/ai`).get()).data() as AiSettingsDoc | undefined
  const active = Boolean(aiDoc?.whatsappActive)
  const apiKey = process.env.ANTHROPIC_API_KEY
  const token = process.env.WHATSAPP_ACCESS_TOKEN
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID

  // AI replies only when: the master switch is ON, the conversation isn't already with a human, and the
  // keys are present. Otherwise the message is just stored + flagged for the desk.
  if (!active || conv.status === 'human' || !apiKey || !token || !phoneId || !aiDoc) {
    conv.needsAttention = true
    // SEBEBİ DE YAZ. Burası eskiden yalnızca bayrağı kaldırıyordu, ve `conv` bir önceki turdan
    // okunmuş belge olduğu için ESKİ sebep (ör. 'hot_lead') olduğu gibi kalıyordu: masa, cevapsız
    // bekleyen bir müşteriyi "satışa hazır" diye görebiliyordu. Bayrağın sebebi bayrakla birlikte
    // yazılır.
    conv.attentionReason = 'unanswered'
    await ref.set(conv, { merge: true })
    logger.info('[wa-webhook] stored, no auto-reply', { sid, active, status: conv.status })
    return
  }

  const links = await sendableLinks(database, sid, aiDoc)
  const facts = await liveFacts(database, ctx, aiDoc?.priceList, links)
  const system = buildSystem(aiDoc)
  const result = await aiReply(apiKey, system, facts, whoBlock(memberFirstName), withoutContactLine(conv.messages, aiDoc))
  if (!result) {
    conv.needsAttention = true
    conv.attentionReason = 'ai_failed'
    await ref.set(conv, { merge: true })
    return
  }
  // OR-147: the assistant asked for a link. It goes out ONLY if the code is on the owner's list;
  // either way the desk is told — a link sent is a payment to follow, a code refused is a sale waiting.
  if (result.linkCode) {
    const link = links.find((l) => l.code === result.linkCode)
    const base = process.env.PUBLIC_APP_URL ?? ''
    if (link && base) {
      result.reply = `${result.reply}\n\n${linkLine(link, payUrl(base, sid, link.id))}`
      conv.aiPaymentLink = { linkId: link.id, label: link.label, amountKurus: link.amountKurus, at: Date.now() }
    } else {
      logger.warn('[wa-webhook] payment link code not sendable', { sid, code: result.linkCode, hasBase: Boolean(base) })
    }
    result.escalate = true
    result.hot = true
  }

  const config: MetaWhatsAppConfig = { phoneNumberId: phoneId, accessToken: token, ...(process.env.WHATSAPP_API_VERSION ? { apiVersion: process.env.WHATSAPP_API_VERSION } : {}) }
  const noticed = withPrivacyNotice(result.reply, conv, aiDoc.privacyNoticeUrl)
  const outgoing = { ...noticed, text: withContactLine(noticed.text, aiDoc) } // number LAST, after the KVKK line
  const sent = await sendWhatsAppText(config, from, outgoing.text)
  if (sent.ok && outgoing.noticed) conv.privacyNoticeAt = Date.now()
  conv.messages = [...conv.messages, { role: 'assistant' as Role, text: outgoing.text, at: Date.now() }].slice(-MAX_HISTORY)
  if (result.stage) {
    conv.stage = result.stage
    conv.reason = result.reason
    await huniyiIlerlet(database, ctx, conv.phone, result.stage)
  }
  // Devret (escalation) only FLAGS the desk (green "operatör devri geliyor" alert). It no longer silences
  // the AI: the assistant KEEPS answering so the customer is never left hanging, until a human actually
  // takes over — the operator clicking "Devral" or replying is what flips status to 'human' (owner).
  if (result.escalate) {
    conv.needsAttention = true
    conv.attentionReason = result.hot ? 'hot_lead' : 'handoff'
    // The desk alert only reaches a browser that is open. A person ready to buy at 21:40 is the
    // exact case where nobody is looking at one, and she is also the case where waiting until
    // tomorrow loses the sale — so this one leaves the building.
    if (result.hot) await tellTheDesk(sid, conv, from)
  }
  await ref.set(conv, { merge: true })
  logger.info('[wa-webhook] replied', { sid, escalate: result.escalate, sent: sent.ok })
}

/** OR-147: the owner-ticked, still-active links — only while online payment is live. */
async function sendableLinks(database: Firestore, sid: string, aiDoc: AiSettingsDoc): Promise<AiPaymentLink[]> {
  try {
    if (!aiDoc.paymentLinkIds?.length) return []
    const pp = (await database.doc(`studios/${sid}/settings/paymentProvider`).get()).data() as
      | { active?: boolean; linkEnabled?: boolean }
      | undefined
    if (pp?.active !== true || pp.linkEnabled === false) return []
    const snaps = await database.getAll(...aiDoc.paymentLinkIds.slice(0, 10).map((id) => database.doc(`studios/${sid}/paytrLinks/${id}`)))
    const stored = snaps
      .filter((d) => d.exists)
      .map((d) => {
        const x = d.data() as { label?: string; amount?: { amount?: number }; maxInstallments?: number; active?: boolean }
        return { id: d.id, label: String(x.label ?? ''), amountKurus: Number(x.amount?.amount ?? 0), maxInstallments: Number(x.maxInstallments ?? 1), active: x.active === true }
      })
      .filter((l) => l.amountKurus > 0 && l.label.length > 0)
    return allowedLinks(aiDoc.paymentLinkIds, stored)
  } catch (e) {
    logger.warn('[wa-webhook] payment links failed', (e as Error)?.message)
    return []
  }
}

/** An unsigned inbound message: kept for inspection, never acted on (see the POST handler). */
async function quarantine(sid: string, from: string, name: string, text: string, msgId: string): Promise<void> {
  try {
    const id = msgId.replace(/[^A-Za-z0-9_.=-]/g, '').slice(0, 200) || `x${Date.now()}`
    await db().doc(`studios/${sid}/whatsappQuarantine/${id}`).set({ from: from.slice(0, 20), name: name.slice(0, 80), text: text.slice(0, 1000), at: Date.now() })
  } catch (e) {
    logger.warn('[wa-webhook] quarantine failed', (e as Error)?.message)
  }
}

// ── Getting a hot lead to a human, off the screen ────────────────────────────────────────────
//
// The desk already has an alert for a handover — a green toast in the panel. It works, and it only
// works while a browser is open on it. The person who says "kayıt olmak istiyorum" at 21:40 is
// precisely the one nobody is looking at a browser for, and precisely the one who is gone by
// morning: she was ready, the moment passed, and the call the next afternoon is a cold call.
//
// So a SALES handover leaves the building through the ordinary notification pipeline — the same one
// the studio already uses for members. Channels are tried in order, so this reaches whatever is
// actually configured today (in-app + e-mail) and starts reaching WhatsApp the day the studio's
// template is approved, with no code change.
//
// Best-effort, always: failing to notify must never cost the customer her reply. The AI has already
// answered her by this point.
export async function tellTheDesk(sid: string, conv: Conversation, phone: string): Promise<void> {
  try {
    const ctx = ctxOf(sid)
    const staff = await new FirestoreIdentityRepository(db()).listStaff(ctx)
    const desk = staff.filter((m) => m.active && (m.role === 'owner' || m.role === 'receptionist'))
    if (desk.length === 0) return

    const deps = notificationDeps(await studioNotificationSettings(ctx.studioId))
    // The last thing SHE said. It is what tells whoever picks this up whether to quote a package or
    // open the door — and it saves them opening the panel to find out.
    const lastFromHer = [...conv.messages].reverse().find((m) => m.role === 'user')?.text ?? ''

    for (const person of desk) {
      let email: string | null = null
      try {
        email = (await getAuth().getUser(person.id as string)).email ?? null
      } catch {
        /* no auth account — in-app still reaches them */
      }
      await notify(deps, ctx, {
        // One alert per conversation per hour: she may send three messages in a row, and three
        // identical alarms are how an alarm stops being read.
        intentId: `hotlead-${phone}-${Math.floor(Date.now() / 3_600_000)}-${person.id}`.slice(0, 180),
        eventId: null,
        eventType: 'crm.hot_lead',
        operationId: newCorrelationId(),
        templateId: 'lead_handoff',
        recipient: { kind: 'staff', id: person.id as string, email, phone: null, displayName: person.displayName },
        params: {
          leadName: conv.name || `WhatsApp ${phone.slice(-4)}`,
          leadPhone: phone,
          lastMessage: lastFromHer.slice(0, 200),
        },
      })
    }
  } catch (e) {
    logger.warn('[wa-webhook] hot lead alert failed', (e as Error)?.message)
  }
}

// Admin one-shot (owner): hand EVERY conversation back to the AI and let it answer the ones that are
// waiting. "Waiting" = the last message is from the customer (a human message with no reply after it);
// where the last message is the AI's own, nothing is pending so we leave it. Token-protected.
async function resumeAll(sid: string): Promise<{ resumed: number; replied: number; total: number }> {
  const database = db()
  const ctx = ctxOf(sid)
  const aiDoc = (await database.doc(`studios/${sid}/settings/ai`).get()).data() as AiSettingsDoc | undefined
  const apiKey = process.env.ANTHROPIC_API_KEY
  const token = process.env.WHATSAPP_ACCESS_TOKEN
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID
  if (!aiDoc?.whatsappActive || !apiKey || !token || !phoneId) return { resumed: 0, replied: 0, total: 0 }

  const facts = await liveFacts(database, ctx, aiDoc?.priceList)
  const system = buildSystem(aiDoc)
  const config: MetaWhatsAppConfig = { phoneNumberId: phoneId, accessToken: token, ...(process.env.WHATSAPP_API_VERSION ? { apiVersion: process.env.WHATSAPP_API_VERSION } : {}) }

  const convs = await database.collection(`studios/${sid}/conversations`).get()
  let resumed = 0
  let replied = 0
  for (const doc of convs.docs) {
    const conv = doc.data() as Conversation
    let changed = false
    if (conv.status === 'human') {
      conv.status = 'ai'
      resumed++
      changed = true
    }
    const last = conv.messages[conv.messages.length - 1]
    if (last?.role === 'user') {
      const result = await aiReply(apiKey, system, facts, whoBlock(await whoIsWriting(database, ctx, conv.phone)), withoutContactLine(conv.messages, aiDoc))
      if (result) {
        const noticed = withPrivacyNotice(result.reply, conv, aiDoc.privacyNoticeUrl)
        const outgoing = { ...noticed, text: withContactLine(noticed.text, aiDoc) } // number LAST, after the KVKK line
        const sent = await sendWhatsAppText(config, conv.phone, outgoing.text)
        if (sent.ok && outgoing.noticed) conv.privacyNoticeAt = Date.now()
        conv.messages = [...conv.messages, { role: 'assistant' as Role, text: outgoing.text, at: Date.now() }].slice(-MAX_HISTORY)
        if (result.stage) {
          conv.stage = result.stage
          conv.reason = result.reason
          await huniyiIlerlet(database, ctx, conv.phone, result.stage)
        }
        conv.needsAttention = result.escalate // AI handled it; only flag the desk if it wants a human
        replied++
        changed = true
      }
    } else if (changed) {
      conv.needsAttention = false // taken back by the AI, nothing pending
    }
    if (changed) await doc.ref.set(conv, { merge: true })
  }
  return { resumed, replied, total: convs.size }
}

export const whatsappWebhook = onRequest({ region: REGION, secrets: [...AI_RECEPTIONIST_SECRETS, 'META_APP_SECRET'] }, async (req, res) => {
  const sid = (req.path ?? '').replace(/^\/+/, '').split('/')[0] || 'retro'

  // ── POST admin one-shot: hand all conversations back to the AI + answer the waiting ones ──
  if (req.method === 'POST' && req.query.admin === 'resume' && req.query.token === process.env.WHATSAPP_VERIFY_TOKEN) {
    const out = await resumeAll(sid)
    res.status(200).json(out)
    return
  }

  // ── GET: Meta verification handshake ──
  if (req.method === 'GET') {
    const mode = req.query['hub.mode']
    const token = req.query['hub.verify_token']
    const challenge = req.query['hub.challenge']
    if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
      res.status(200).send(String(challenge ?? ''))
      return
    }
    res.status(403).send('forbidden')
    return
  }

  // ── POST: Meta's signature (2026-12-23, security review of OR-147) ──
  //
  // This endpoint never checked `X-Hub-Signature-256`, unlike the Instagram one: anyone who knows the
  // URL can invent a customer, spend AI money and make our number write to a stranger. It is checked
  // now, and an unsigned message NEVER TOUCHES A CONVERSATION: no AI reply, no outbound message, no lead,
  // and nothing written into `conversations` — a forged line stored there would later sit in the AI's
  // history, and a forged first contact would make the real one look "not new" and skip her lead. It
  // goes to `whatsappQuarantine` (server-only, one doc per message id) so a wrong secret is visible
  // rather than silent. The WhatsApp number may sit under a different Meta app than Instagram: if real
  // customers land there, WHATSAPP_SIGNATURE_OBSERVE_ONLY=1 restores the old behaviour while the right
  // secret is bound.
  const signed = verifyMetaSignature(req.rawBody ?? Buffer.from(''), req.get('x-hub-signature-256'), process.env.META_APP_SECRET ?? '')
  const trusted = signed || process.env.WHATSAPP_SIGNATURE_OBSERVE_ONLY === '1'
  if (!signed) logger.warn('[wa-webhook] unsigned POST', { sid, trusted, hasHeader: Boolean(req.get('x-hub-signature-256')) })

  // ── POST: inbound messages ──
  try {
    const body = (typeof req.body === 'object' ? req.body : JSON.parse(req.rawBody?.toString('utf8') || '{}')) as {
      entry?: { changes?: { value?: { contacts?: { profile?: { name?: string }; wa_id?: string }[]; messages?: { from?: string; id?: string; type?: string; text?: { body?: string }; referral?: unknown }[] } }[] }[]
    }
    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value ?? {}
        const nameByWa = new Map<string, string>()
        for (const c of value.contacts ?? []) if (c.wa_id) nameByWa.set(c.wa_id, c.profile?.name ?? '')
        for (const m of value.messages ?? []) {
          if (m.type !== 'text' || !m.from || !m.id || !m.text?.body) continue
          if (!trusted) {
            await quarantine(sid, m.from, nameByWa.get(m.from) ?? '', m.text.body, m.id)
            continue
          }
          await processMessage(sid, m.from, nameByWa.get(m.from) ?? '', m.text.body, m.id, whatsappAdId(m))
        }
      }
    }
  } catch (e) {
    logger.error('[wa-webhook] POST failed', (e as Error)?.message ?? e)
  }
  // Always 200 so Meta doesn't storm retries; failures are logged + surfaced to the desk.
  res.status(200).send('OK')
})

// For `tools/migration/ai-prova-*.ts` only — rehearse the assistant against live settings without sending a
// WhatsApp message. Not re-exported from `index.ts`, so it is never deployed as a function.
export const __rehearsal = { buildSystem, liveFacts, aiReply }
