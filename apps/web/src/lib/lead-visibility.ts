// ── PANODAKİ LEAD SATIRI NE ZAMAN SUSAR (owner, 2026-12-17) ─────────────────────────────────
//
// *"WP lead dönüş yapınlar: burada dönüş yaptıysak buraya gelmesin; not yazdıysak orada devam ediyor —
// düşünecek, dönecek veya düşünmüyor diye bir dropdown ile seçenek çıksın, böyle dediyse ona göre buraya
// gelsin gelmesin."*
//
// 92 satırlık bir "dönüş yapın" listesi, dönüşü yapılmış olanlarla dolu olduğu için okunmuyordu. İki kural:
//
//  1. CEVAP VERDİYSEK satır düşer. Bir insan sohbete yazdıysa (panelden, Instagram uygulamasından) ve
//     kişi o zamandan beri yazmadıysa, top karşı taraftadır. Kişi yeniden yazarsa satır geri gelir.
//  2. SONUÇ SEÇİLDİYSE ona göre:
//     · Devam ediyor  → satır listede kalır (notuyla).
//     · Düşünecek, dönecek → THINKING_DAYS gün susar, sonra notuyla geri gelir: "dönecek" deyip dönmeyeni
//       unutmamak için. Kişi bu arada yazarsa hemen geri gelir.
//     · Düşünmüyor → bir daha gelmez; Satış Hunisi'nde lead "kaybedildi" olur. Kişi yeniden yazarsa gelir.
//
// SAF: tarih dışarıdan verilir; sınır burada, testi yanında.

export type LeadFollowUpStatus = 'ongoing' | 'thinking' | 'declined' | 'no_answer'

export interface LeadFollowUp {
  readonly status: LeadFollowUpStatus
  readonly note: string
  readonly at: number
  readonly byName?: string
}

export const LEAD_FOLLOW_UP_LABEL: Readonly<Record<LeadFollowUpStatus, string>> = {
  ongoing: 'Devam ediyor',
  thinking: 'Düşünecek, dönecek',
  declined: 'Düşünmüyor',
  no_answer: 'Aradım, açmadı',
}

/** "Düşünecek, dönecek" diyen kişi bu kadar gün panoya gelmez. */
export const THINKING_DAYS = 7
const GUN_MS = 86_400_000

interface ConvLike {
  readonly status?: unknown
  readonly messages?: readonly { role?: string; at?: number }[]
  readonly lastUserAt?: unknown
  readonly humanRepliedAt?: unknown
  readonly leadFollowUp?: LeadFollowUp | null
}

/** Kişinin son yazdığı an. Instagram bunu alan olarak tutuyor; WhatsApp için mesajlardan okunur. */
export function lastUserAtOf(c: ConvLike): number {
  if (typeof c.lastUserAt === 'number') return c.lastUserAt
  const msgs = c.messages ?? []
  for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i]?.role === 'user') return Number(msgs[i]?.at ?? 0)
  return 0
}

/**
 * Bir insan, kişinin son mesajından SONRA cevap verdi mi?
 * `humanRepliedAt` 17 Aralık'tan beri yazılıyor. Ondan önceki sohbetler için: sohbet insanda
 * (`status: 'human'`) ve son söz bizde — panelden cevap tam olarak bu izi bırakıyordu.
 */
export function humanRepliedSinceUser(c: ConvLike): boolean {
  const user = lastUserAtOf(c)
  if (typeof c.humanRepliedAt === 'number') return c.humanRepliedAt > user
  const msgs = c.messages ?? []
  const last = msgs[msgs.length - 1]
  return c.status === 'human' && last?.role === 'assistant'
}

export type LeadHiddenReason = 'replied' | 'thinking' | 'declined'

/** Satır şu an panodan düşüyor mu, düşüyorsa neden. `null` ⇒ görünür. */
export function leadHiddenReason(c: ConvLike, now: number): LeadHiddenReason | null {
  const user = lastUserAtOf(c)
  const f = c.leadFollowUp
  // Sonuç seçildikten SONRA yazdıysa, seçim eskidi: konuşma yeniden başladı.
  if (f && user <= f.at) {
    if (f.status === 'declined') return 'declined'
    if (f.status === 'thinking' && now - f.at < THINKING_DAYS * GUN_MS) return 'thinking'
  }
  if (humanRepliedSinceUser(c)) return 'replied'
  return null
}
