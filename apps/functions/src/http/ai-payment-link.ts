// ── The assistant sends a payment link itself (owner, 2026-12-23, OR-147) ─────────────────────
//
// *"Böyle durumlarda hemen üyelik için ödeme linki atsın."* A customer said "3 aylık paket almak
// istiyorum" at 18:30, the assistant answered "yetkilimiz birkaç dakika içinde linkinizi iletecek",
// and she sat waiting. The handover was right when the assistant had nothing to send; it is wrong now
// that the studio keeps ready-made links.
//
// THE ASSISTANT NEVER MAKES A LINK AND NEVER NAMES AN AMOUNT. It may only point at a link the owner
// created in Ayarlar › Ödeme Linkleri AND ticked "AI gönderebilir". It writes a short code
// (`[[LINK:L1]]`); this module resolves the code against that list and appends the real URL. A code
// that is not on the list resolves to nothing — the reply still goes out, the link does not, and
// the conversation is handed to the desk. So a model that invents a code, mistypes one, or is talked
// into "send me the 8.000 link" cannot put a link in anyone's hands the owner did not approve.
//
// Pure: the caller reads Firestore and the environment.

export interface AiPaymentLink {
  readonly code: string // L1, L2 … — what the model writes
  readonly id: string
  readonly label: string
  readonly amountKurus: number
  readonly maxInstallments: number
}

export interface StoredLink {
  readonly id: string
  readonly label: string
  readonly amountKurus: number
  readonly maxInstallments: number
  readonly active: boolean
}

const tl = (kurus: number) => `${(kurus / 100).toLocaleString('tr-TR')} TL`

/**
 * The links the assistant may send: allowed by the owner AND still active, in the owner's order.
 * Codes are positional, so they are rebuilt on every message from the same list the facts are built
 * from — the code the model saw is the code that is resolved.
 */
export function allowedLinks(allowedIds: readonly string[] | undefined, stored: readonly StoredLink[]): AiPaymentLink[] {
  if (!allowedIds || allowedIds.length === 0) return []
  const byId = new Map(stored.filter((l) => l.active).map((l) => [l.id, l]))
  const out: AiPaymentLink[] = []
  for (const id of allowedIds) {
    const l = byId.get(id)
    if (!l) continue
    out.push({ code: `L${out.length + 1}`, id: l.id, label: l.label, amountKurus: l.amountKurus, maxInstallments: l.maxInstallments })
  }
  return out
}

/** The prompt block. Empty list → empty string: the old "hand over" rule stays in force. */
export function linkFacts(links: readonly AiPaymentLink[]): string {
  if (links.length === 0) return ''
  const rows = links
    .map((l) => `- ${l.code}: ${l.label} — ${tl(l.amountKurus)}${l.maxInstallments > 1 ? ` (kredi kartına ${l.maxInstallments} taksite kadar)` : ''}`)
    .join('\n')
  return `ÖDEME LİNKİ GÖNDEREBİLİRSİN (owner, 23.12.2026): Müşteri aşağıdaki paketlerden BİRİNİ almak istediğini AÇIKÇA söylediyse ("3 aylık almak istiyorum", "kayıt olayım", "linki gönderin") yetkiliye bekletme — linki SEN gönder. Bunun için kısa bir cevap yaz (paket adı + tutar + "ödeme linkiniz aşağıda") ve cevabın sonuna AYRI SATIRA yalnızca kodu yaz, ör. [[LINK:L1]]. Sistem gerçek linki mesajın altına ekler; URL'yi SEN YAZMA, uydurma. Ayrıca [[DEVRET:SATIS]] yaz ki resepsiyon ödemeyi takip etsin.
KURALLAR: Kodu yalnızca müşterinin istediği paketle BİREBİR aynı paket için yaz — süre ve tutar konuştuğunuzla aynı olmalı. Hangi paket olduğu belli değilse önce sor, link yazma. Listede olmayan bir paket (pilates, PT, başka süre) istenirse link YAZMA, eski kural geçerli: [[DEVRET:SATIS]]. Aynı sohbette link zaten gönderildiyse tekrar isteyince yine yazabilirsin, istemeden tekrar gönderme. Ödemeden SONRA ne olacağını yalnızca şöyle söyle: "ödemeniz bize ulaşınca ekibimiz üyeliğinizi başlatıp size buradan yazacak" — giriş bilgisi, şifre, uygulama, başlangıç tarihi gibi başka bir şey VAAT ETME. Listede olmayan paket için "buradan iletemiyorum" DEME; "yetkilimiz linkinizi birazdan buradan iletecek" de.
GÖNDERİLEBİLİR LİNKLER:
${rows}`
}

/** The code the model wrote, or null. First one wins: one link per message. */
export function linkCodeOf(text: string): string | null {
  const m = text.match(/\[\[?\s*LINK\s*:\s*(L\d{1,2})\s*\]?\]?/i)
  return m ? m[1]!.toUpperCase() : null
}

/** Removes every link marker from the visible text. */
export function stripLinkMarkers(text: string): string {
  return text.replace(/\[\[?\s*LINK\s*:[^\]\n]*\]?\]?/gi, '').replace(/\n{3,}/g, '\n\n').trim()
}

export function payUrl(base: string, studioId: string, linkId: string): string {
  return `${base.replace(/\/+$/, '')}/pay/${linkId}?s=${encodeURIComponent(studioId)}`
}

/** The line appended under the reply. */
export function linkLine(link: AiPaymentLink, url: string): string {
  return `💳 ${link.label} · ${tl(link.amountKurus)}\n${url}`
}
