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

//
// ── SONUÇLAR AYAR, HATIRLATMA TARİH (owner, 2026-12-23) ───────────────────────────────────────
//
// *"Bana bunu hatırlat seçeneği olsun: yarın, 3 gün, 1 hafta, 2 hafta, 1 ay… Ne dedi'yi seçmeden sadece not
// ekleyerek de kaydedebilsin. Ne dedi kısmını özelleştirebilsin, ayarlarda. Hatırlatma seçilirse lead'de
// görünme o seçeneğe bağlı kalsın; devam ediyor, düşünüyor ve aradım açmadı'da mutlaka hatırlatma sorulsun,
// düşünmüyor'da sorulmasın — bu ayarı da operatör kendi istediği gibi özelleştirsin."*
//
// Sonuç listesi artık VERİ (`settings/leadOutcomes`); her sonucun iki bayrağı var: hatırlatma zorunlu mu,
// lead'i kapatıyor mu. Satır, seçilen hatırlatma gününe kadar susar ve o gün notuyla geri gelir — kişi bu
// arada yazarsa hemen. Eski "düşünecek → 7 gün" kuralı yalnızca hatırlatma alanı OLMAYAN eski kayıtlar için.

/** Varsayılan dört sonucun kimlikleri. Lead geçmişindeki (`Interaction`) karşılıkları bunlara bağlı. */
export type LeadFollowUpStatus = 'ongoing' | 'thinking' | 'declined' | 'no_answer'

export interface LeadOutcome {
  readonly id: string
  readonly label: string
  /** Bu sonuç seçilince hatırlatma tarihi zorunlu. */
  readonly askReminder: boolean
  /** Bu sonuç lead'i kapatır: satır bir daha gelmez, Satış Hunisi'nde kaybedildi. */
  readonly closesLead: boolean
}

export const DEFAULT_LEAD_OUTCOMES: readonly LeadOutcome[] = [
  { id: 'ongoing', label: 'Devam ediyor', askReminder: true, closesLead: false },
  { id: 'thinking', label: 'Düşünecek, dönecek', askReminder: true, closesLead: false },
  { id: 'declined', label: 'Düşünmüyor', askReminder: false, closesLead: true },
  { id: 'no_answer', label: 'Aradım, açmadı', askReminder: true, closesLead: false },
]

export interface LeadFollowUp {
  /** Seçilen sonucun kimliği; yalnızca not yazıldıysa `null`. */
  readonly status: string | null
  /** Sonucun o anki adı — ayarlarda adı değişse ya da sonuç silinse de satır ne seçildiğini söyler. */
  readonly label?: string
  readonly closesLead?: boolean
  readonly note: string
  readonly at: number
  readonly byName?: string
  /** Satır bu ana kadar susar. Alan YOKSA eski kayıttır (2026-12-23 öncesi); `null` ⇒ hatırlatma seçilmedi. */
  readonly remindAt?: number | null
}

export const LEAD_FOLLOW_UP_LABEL: Readonly<Record<LeadFollowUpStatus, string>> = {
  ongoing: 'Devam ediyor',
  thinking: 'Düşünecek, dönecek',
  declined: 'Düşünmüyor',
  no_answer: 'Aradım, açmadı',
}

/** Satırın altında görünen sonuç adı. */
export function followUpLabel(f: LeadFollowUp): string {
  if (f.label) return f.label
  return f.status ? (LEAD_FOLLOW_UP_LABEL[f.status as LeadFollowUpStatus] ?? '') : ''
}

export const REMINDER_OPTIONS = [
  { id: 'tomorrow', label: 'Yarın' },
  { id: '3d', label: '3 gün sonra' },
  { id: '1w', label: '1 hafta sonra' },
  { id: '2w', label: '2 hafta sonra' },
  { id: '1m', label: '1 ay sonra' },
] as const
export type ReminderOption = (typeof REMINDER_OPTIONS)[number]['id']

/**
 * Hatırlatma ANI: stüdyo günü (İstanbul, UTC+3, yaz saati yok) olarak N gün / 1 ay sonrasının 00:00'ı — satır
 * o günün sabahı panoda olur, saatine değil. SAF: `now` dışarıdan.
 */
export function reminderAt(option: ReminderOption, now: number): number {
  const TR = 3 * 3_600_000
  const d = new Date(now + TR) // UTC alanları İstanbul takvimini okur
  const y = d.getUTCFullYear()
  const m = d.getUTCMonth()
  const g = d.getUTCDate()
  const add = { tomorrow: 1, '3d': 3, '1w': 7, '2w': 14 } as const
  const target =
    option === '1m'
      ? Date.UTC(y, m + 1, Math.min(g, new Date(Date.UTC(y, m + 2, 0)).getUTCDate()))
      : Date.UTC(y, m, g + add[option])
  return target - TR
}

/** "Düşünecek, dönecek" diyen kişi bu kadar gün panoya gelmez — yalnızca hatırlatma alanı olmayan ESKİ kayıtlar. */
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

export type LeadHiddenReason = 'replied' | 'thinking' | 'declined' | 'reminder'

/** Satır şu an panodan düşüyor mu, düşüyorsa neden. `null` ⇒ görünür. */
export function leadHiddenReason(c: ConvLike, now: number): LeadHiddenReason | null {
  const user = lastUserAtOf(c)
  const f = c.leadFollowUp
  // Sonuç seçildikten SONRA yazdıysa, seçim eskidi: konuşma yeniden başladı.
  if (f && user <= f.at) {
    if (f.closesLead || f.status === 'declined') return 'declined'
    if (typeof f.remindAt === 'number') {
      // Hatırlatma günü geldiyse satır döner — "cevap verdik" kuralı onu yeniden susturamaz: hatırlatmanın anlamı bu.
      return now < f.remindAt ? 'reminder' : null
    }
    if (f.remindAt === undefined && f.status === 'thinking' && now - f.at < THINKING_DAYS * GUN_MS) return 'thinking'
  }
  if (humanRepliedSinceUser(c)) return 'replied'
  return null
}

/**
 * "OPERATÖR BEKLİYOR" SATIRI DA NOTLA SUSAR (owner, 2026-12-24).
 *
 * *"Bunlara not yazdığında buradan gitmesi doğru olmaz mı, böyle çok gibi duruyorlar."* Operatör bekleyen
 * satır "cevap verdik" kuralıyla susmaz — AI devretti, karşıda bekleyen biri var. Ama resepsiyon o kişiyle
 * ilgilenip sonuç/not yazdıysa (telefonla aradı, kapıda kaydetti) ilgilenilmiştir: satır hatırlatma gününe
 * kadar susar, lead kapatan sonuçta hiç gelmez. Kişi notun ARDINDAN yeniden yazarsa hemen döner —
 * `leadHiddenReason` yalnızca notun kişinin son mesajından sonra yazıldığı durumda susturur.
 */
export function leadRowHidden(c: ConvLike, now: number, waiting: boolean): boolean {
  const why = leadHiddenReason(c, now)
  if (!why) return false
  return waiting ? why !== 'replied' : true
}

/**
 * YEDİ GÜN SINIRI (owner, 2026-12-25).
 *
 * *"Bu kadar WP lead bugün mü ilgilenmesi gerekiyor?"* — 4 Aralık reklamının 90 satırının 72'si 7+ gündür
 * sessizdi ve 89'unda son sözü AI söylemişti ("dönüş yaptıysak gelmesin" yalnızca insan cevabını sayıyor).
 * Ölçüm owner'a gösterildi (7 gün → 18 satır, 14 → 53, sınırsız → 90); owner 7'yi seçti. 2026-10-02'deki
 * "hepsi gelsin" kararını daraltır: kampanya dönemi hâlâ sınır, ama dönem içinde son 7 günde yazışılmamış
 * satır günlük listeye gelmez. Satış Hunisi'nde ve Sohbetler'de durur.
 *
 * İstisnalar: operatör bekleyen satır (karşıda bekleyen biri var) ve hatırlatma günü GELMİŞ satır
 * (hatırlatmanın anlamı bu) yaşına bakılmadan görünür. Sınır: tam 7 gün geçmişse düşer, 6 gün 23 saat kalır.
 */
export const LEAD_MAX_AGE_DAYS = 7

export function leadTooOld(c: ConvLike & { readonly lastAt?: unknown }, now: number, waiting: boolean): boolean {
  if (waiting) return false
  const f = c.leadFollowUp
  if (f && typeof f.remindAt === 'number' && f.remindAt <= now && lastUserAtOf(c) <= f.at) return false
  const last = Number(c.lastAt ?? now)
  return now - last >= LEAD_MAX_AGE_DAYS * GUN_MS
}
