import { FirestoreCrmRepository, type TenantContext } from '@studio/core'

import { loadNotCustomerKeys } from './conversation-exclusions'
import { adminDb } from './firebase-admin'
import type { AdvisorItem } from './advisor-query'
import { followUpLabel, leadRowHidden, leadTooOld, type LeadFollowUp } from '@/lib/lead-visibility'

// WHATSAPP LEAD'LERİ, PANODA (owner, 2026-09-01'de yeniden yazıldı).
//
// ── NE BOZUKTU ──────────────────────────────────────────────────────────────────────────────
//
// Liste sıcaklığa bakıyordu ve 184 sohbetin 82'si "sıcak"tı. Panoda 24 satır vardı ve 24'ü de
// "Sıcak lead" diyordu. Nüfusun yarısına uyan bir etiket hiçbir şeyi sıralamaz — Işıl 24 satıra bakıp
// hangisini önce arayacağını yine kendisi çıkarmak zorundaydı.
//
// ── NE DEĞİŞTİ ──────────────────────────────────────────────────────────────────────────────
//
// Artık AI'ın gördüğü AŞAMA kullanılıyor (randevu → fiyat → bilgi) ve sıralama ondan çıkıyor:
// bugün kapıya gelecek biri, fiyat sormuş birinden önce gelir. Etiket de ne yapılacağını söylüyor.
//
// ── SESSİZLİK, AYRI BİR ÖLÇÜ ───────────────────────────────────────────────────────────────
//
// Owner sordu: lead'lere belirli aralıklarla "hâlâ ilgileniyor musunuz" diye otomatik yazılsın mı?
// Ölçüldü: "sıcak" 82 sohbetin 61'i 7+ gündür, 55'i 14+ gündür sessiz.
//
// Otomatik GÖNDERİM yapılmadı, bilerek. Üç sebep: 24 saat penceresi dışında her mesaj Meta'ya
// konuşma başına ücret; istenmeyen takip mesajı engelleme/şikâyet getirir ve numaranın kalite puanını
// düşürür — ki o numara artık stüdyonun satış hattı; ve bunlar üye değil, kampanya izinleri yok.
//
// Onun yerine HATIRLATMA otomatikleştirildi (owner onayı): fiyat almış ve susmuş kişi panoda
// "X gündür sessiz" diye çıkar, tek tıkla sohbeti açılır, yazıp yazmamaya Işıl karar verir. Bedeli
// sıfır, riski sıfır, ve kararı veren yine insan.

/** Sessiz sayılmak için geçmesi gereken gün. Fiyat almış birinin cevabı bir günde gelmeyebilir. */
const SESSIZ_GUN = 3
const GUN_MS = 86_400_000

type Asama = 'randevu' | 'fiyat' | 'bilgi'

/** Eski sıcaklık kayıtları hâlâ okunuyor: aşama yazılmamış sohbetler bir gecede yok olmasın. */
const ESKI: Record<string, Asama> = { sıcak: 'fiyat', ılık: 'bilgi', soğuk: 'bilgi' }

const BASLIK: Record<Asama, string> = {
  randevu: 'Randevulu',
  fiyat: 'Fiyat verildi',
  bilgi: 'Bilgi alıyor',
}

/** Sıra: kapıya gelecek olan, fiyat sormuş olandan önce gelir. */
const ONCELIK: Record<Asama, number> = { randevu: 0, fiyat: 1, bilgi: 2 }

export async function hotLeadAdvisorItems(ctx: TenantContext): Promise<readonly AdvisorItem[]> {
  const col = adminDb().collection(`studios/${ctx.studioId}/conversations`)

  // ── SON KAMPANYA, HEPSİ (owner, 2026-10-02) ───────────────────────────────────────────────
  //
  // *"Tüm WP lead'ler gelsin, en son başlatılan reklam kampanyası buraya gelsin, eski kampanyalar
  // gelmesin, en güncel olanlar en başa."*
  //
  // Eskiden sınır "en son 50 sohbet"ti — bu ne bir kampanyadır ne de bir liste: sohbet trafiği
  // arttıkça pencere daralıyor, kampanyanın ilk günlerinde yazanlar sessizce düşüyordu. Artık sınır
  // DÖNEMİN KENDİSİ: panodaki liste, Sohbetler ekranının ve satış hunisinin baktığı aynı reklam
  // dönemine bakıyor (`getCurrentAdPeriod` — en son başlayan dönem; bir dönem ancak bir sonrakinin
  // başlamasıyla biter).
  //
  // Dönem tanımlı değilse eski davranış sürüyor: uydurma bir sınır koymaktansa en son 50 sohbet.
  const period = await new FirestoreCrmRepository(adminDb()).getCurrentAdPeriod(ctx)
  const snap = period
    ? await col.where('lastAt', '>=', period.startedAt as number).orderBy('lastAt', 'desc').limit(300).get()
    : await col.orderBy('lastAt', 'desc').limit(50).get()
  // "Müşteri değil" işaretli sohbetler (iş, işbirliği, reklam) panoya düşmez (owner, 2026-11-24).
  const notCustomer = await loadNotCustomerKeys(String(ctx.studioId))
  const now = Date.now()
  const rows: { item: AdvisorItem; sira: number }[] = []

  for (const d of snap.docs) {
    if (notCustomer.has(d.id)) continue
    const c = d.data() as Record<string, unknown>
    const asama = ((c.stage as Asama | undefined) ?? ESKI[String(c.temp ?? '')] ?? null) as Asama | null
    const waiting = Boolean(c.needsAttention)
    if (!asama && !waiting) continue
    // Dönüş yapıldıysa ya da sonuç "düşünecek / düşünmüyor" ise satır susar (owner, 2026-12-17 — lead-visibility).
    // Operatör bekleyen satır cevapla susmaz, ama not/sonuç yazıldıysa o da susar (owner, 2026-12-24).
    if (leadRowHidden(c as Parameters<typeof leadRowHidden>[0], now, waiting)) continue
    // Son 7 günde yazışılmamış satır günlük listeye gelmez (owner, 2026-12-25 — lead-visibility).
    if (leadTooOld(c as Parameters<typeof leadTooOld>[0], now, waiting)) continue
    const takip = (c.leadFollowUp as LeadFollowUp | undefined) ?? null

    // IG-1: open by the conversation KEY; name an Instagram lead by her @username, never by the raw id.
    const key = d.id
    const instagram = c.channel === 'instagram'
    const phone = String(c.phone || (instagram ? '' : d.id))
    const name = String(c.name || (c.handle ? `@${String(c.handle)}` : phone ? phone.slice(-6) : 'Instagram kişisi'))
    const kanal = instagram ? 'Instagram' : 'WhatsApp'
    const gun = Math.floor((now - Number(c.lastAt ?? now)) / GUN_MS)
    const sessiz = gun >= SESSIZ_GUN

    // ÜÇ GÜN KURALI KALKTI (owner, 2026-10-02: *"hepsi gelsin, üç gün kuralı da kalksın"*).
    //
    // Eskiden "bilgi alıyor" aşamasındaki ve son üç gün içinde yazmış biri panoya hiç çıkmıyordu —
    // gerekçesi "dün yazana dönüş yapın demek erken"di. Owner kampanyanın TAMAMINI görmek istiyor:
    // kimin aranacağına kendisi karar veriyor, liste ona karar verdirmiyor.
    //
    // `sessiz` yine hesaplanıyor ama artık yalnızca ETİKET için ("5 gündür sessiz"); bir şeyi
    // listeden düşürmüyor. Kaç gündür sessiz olduğu hâlâ sıralamanın anahtarı.

    const baslik = waiting
      ? `${name} — operatör bekliyor (${kanal})`
      : `${BASLIK[asama!]}: ${name}${sessiz ? ` · ${gun} gündür sessiz` : ''}`

    // Sessizlik, aşamanın YERİNE değil YANINA yazılır: fiyat alıp susan biriyle hiç konuşmadan susan
    // biri aynı şey değildir, ve ilki çok daha değerlidir.
    const detay = waiting
      ? String(c.reason || 'Operatör bekliyor.')
      : sessiz
        ? `${String(c.reason || 'İlgileniyordu')} — ${gun} gündür yazmadı, bir dönüş yapın.`
        : String(c.reason || 'İlgili görünüyor — bir an önce dönün.')

    // Seçilen sonuç ve notu satırın altında: "Devam ediyor — cumartesi gelecek". `detail`e YAZILMAZ: detail AI
    // anlatıcısına gider ve resepsiyonun serbest notu isim/telefon taşıyabilir (#6 ruhu — PII LLM'e gitmez).
    const takipNotu = takip
      ? { text: [followUpLabel(takip), takip.note].filter(Boolean).join(' — '), byName: takip.byName ?? '', at: takip.at }
      : null

    rows.push({
      item: {
        id: instagram ? `ig:${key}` : `wa:${phone}`,
        kind: 'hot_lead',
        // Kapıya gelecek olan ve operatör bekleyen ACİL. Gerisi normal — her şeyi acil yapan liste,
        // hiçbir şeyi acil yapmaz.
        severity: waiting || asama === 'randevu' ? 'urgent' : 'attention',
        subject: { id: key, name },
        title: baslik,
        detail: detay,
        ...(takipNotu ? { lastNote: takipNotu } : {}),
        href: `/conversations?phone=${encodeURIComponent(key)}`,
        actionLabel: 'Sohbeti aç',
      },
      // ÖNCE EN GÜNCEL (owner, 2026-09-28): *"en güncel wp lead'ler gelsin, eskiler öne geçmiş."*
      //
      // Eski sıra en uzun süredir susanı öne alıyordu — gerekçesi "kaybetmeye en yakın olan odur"du.
      // Sahadaki cevap bunun tersi çıktı: on gündür susan biri zaten kaybedilmiştir, üç gün önce
      // fiyat sormuş biri hâlâ karar aşamasındadır. Listenin başı, dönüşün gerçekten işe yarayacağı
      // yer olmalı.
      //
      // Tek istisna operatör bekleyen: o, süre meselesi değil — karşıda cevap bekleyen bir insan var.
      // Aşama artık yalnızca eşitlik bozucu: aynı gün yazmış iki kişiden randevulu olan önce gelir.
      sira: waiting ? -1 : Math.min(gun, 999) * 10 + ONCELIK[asama!],
    })
  }

  return rows.sort((a, b) => a.sira - b.sira).map((r) => r.item)
}
