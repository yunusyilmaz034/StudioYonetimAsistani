// `@studio/core/client` — the CLIENT-SAFE surface (AD-71).
//
// This is the ONLY entry the React Native app (`apps/mobile`) and the member HTTP API
// (`apps/web/src/app/api/member`) share. It is deliberately SELF-CONTAINED: it imports nothing from
// the core barrel, so `firebase-admin`, `ulid`, `firestore` and every other server-only dependency
// stay out of the phone's bundle. Everything here is a plain type or a pure, dependency-free helper.
//
// The shapes mirror the web member portal's DTOs (`apps/web/src/server/portal-query.ts`) and the
// training domain, but expressed in WIRE form: ids are strings, timestamps are epoch-millisecond
// numbers, money is an integer in kuruş. Branded types and `Instant` never cross the wire.

// ── Result envelope (mirrors the server's Result, primitives only) ──────────────────────────
export interface ApiError {
  readonly code: string
  readonly message?: string
}
export type ApiResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: ApiError }

// ── Shared enums (redeclared as wire strings, not imported from core internals) ─────────────
export type ClassCategory = 'pilates_group' | 'fitness' | 'private'
export type ProgramStatus = 'draft' | 'active' | 'completed' | 'archived'
export type FeedbackStatus = 'open' | 'answered' | 'resolved'
export const FEEDBACK_REASONS = ['pain', 'too_easy', 'too_hard', 'not_felt', 'machine_busy', 'video_unclear', 'other'] as const
export type FeedbackReason = (typeof FEEDBACK_REASONS)[number]
export type PhotoAngle = 'front' | 'side' | 'back'
export type NotificationChannel = 'in_app' | 'email' | 'sms' | 'whatsapp' | 'push'

// The reason a member cannot book a session she can see (null = she can). Server-decided.
export type BlockedReason = 'full' | 'no_credit' | 'self_booking_off' | 'past' | null

// ── Dashboard / packages / reservations ─────────────────────────────────────────────────────
export interface MemberPackage {
  readonly entitlementId: string
  readonly productName: string
  readonly category: string
  readonly remaining: number | null // null = unlimited (a period package has no counter)
  readonly validUntil: number // epoch ms
  readonly balanceDue: number // kuruş
}

export interface MemberReservation {
  readonly reservationId: string
  readonly sessionId: string
  readonly serviceName: string
  readonly trainerName: string | null
  readonly roomName: string | null
  readonly category: string
  readonly startsAt: number // epoch ms
  readonly endsAt: number
  readonly status: string
  readonly cancellationWindowHours: number
  readonly lateCancellationConsumesCredit: boolean
}

export interface MemberDashboard {
  readonly memberName: string
  readonly upcoming: readonly MemberReservation[]
  readonly packages: readonly MemberPackage[]
  readonly balanceDue: number // kuruş
}

export interface MemberReservations {
  readonly upcoming: readonly MemberReservation[]
  readonly past: readonly MemberReservation[]
}

/** Bir demetin tek bileşeni — bir kredi yarısı ya da bir giriş yarısı. */
export interface MemberSubscriptionComponent {
  readonly entitlementId: string
  readonly category: string
  readonly remaining: number | null
  readonly total: number | null
  readonly fitnessEntry: { readonly used: number; readonly allowance: number } | null
}

/**
 * Üyenin TUTTUĞU paket — deponun satırı değil.
 *
 * Hibrit bir ürün kategori duvarı yüzünden bileşen başına bir entitlement yazar (bir pilates
 * kredisi, bir fitness girişi). Üye ise tek bir paket aldı, tek fiyat ödedi, tek bitiş tarihi var —
 * bu yüzden burası bir demeti TEK satır olarak taşır ve dökümünü `components`e koyar.
 */
export interface MemberSubscription {
  readonly entitlementId: string
  readonly productName: string
  readonly category: string
  readonly remaining: number | null
  readonly total: number | null
  readonly validUntil: number
  /**
   * Geçerliliğin BAŞLADIĞI an — satın alma anıyla aynı olmak zorunda değil (ileri tarihli satış).
   * İsteğe bağlı: eski istemciler görmez, ve eski sürümlerin cevabı okumayı sürdürmesi gerekiyor.
   */
  readonly validFrom?: number
  readonly purchasedAt: number
  readonly status: string
  // Fitness serbest-giriş cap (v1.27) — present only on a capped fitness membership. `used` door
  // check-ins of `allowance`; remaining = allowance − used (soft, so `used` may exceed `allowance`).
  readonly fitnessEntry: { readonly used: number; readonly allowance: number } | null
  /** Demetin dökümü; normal pakette tek elemanlı. İsteğe bağlı — eski istemciler yok sayar. */
  readonly components?: readonly MemberSubscriptionComponent[]
}
export interface MemberSubscriptions {
  readonly active: readonly MemberSubscription[]
  readonly past: readonly MemberSubscription[]
}

// ── Agenda (what she may see & whether she may book) ────────────────────────────────────────
export interface MemberSession {
  readonly sessionId: string
  readonly serviceName: string
  readonly category: string
  readonly trainerName: string | null
  readonly roomName: string | null
  readonly startsAt: number
  readonly endsAt: number
  readonly capacity: number
  readonly bookedCount: number
  readonly cancellationWindowHours: number
  readonly isAssignedToMe: boolean
  readonly alreadyBooked: boolean
  readonly blockedReason: BlockedReason
  /**
   * What booking this class will cost her. `null` ⇒ she cannot book it.
   *
   * Optional so an app running against an older server (or an older app against this one) reads it
   * as "unknown" and simply says less, rather than crashing or inventing a number. Store releases
   * are slow; a field that only exists on one side of the wire must never be load-bearing.
   */
  readonly cost?: BookingCost | null
}

/** A credit package spends one credit; an unlimited membership spends nothing. */
export type BookingCost = { readonly kind: 'credit'; readonly remainingAfter: number } | { readonly kind: 'unlimited' }

export interface MemberAgenda {
  readonly sessions: readonly MemberSession[]
  readonly hasActivePackage: boolean
}

// ── Profile ─────────────────────────────────────────────────────────────────────────────────
export interface MemberProfile {
  readonly fullName: string
  readonly phone: string
  readonly birthDate: string | null // LocalDate
  readonly email: string | null
  readonly emergencyName: string | null
  readonly emergencyPhone: string | null
  readonly avatarUrl?: string | null // a short-lived signed URL for her profile photo
}

// ── Training: exercise guide + programme (wire snapshot) ─────────────────────────────────────
export interface ExerciseGuide {
  readonly nameTr: string
  readonly muscleGroup: string
  readonly equipment: string
  readonly description: string
  readonly tips: string
  readonly commonMistakes: string
  readonly videoUrl: string | null
  readonly photoUrl: string | null
  readonly gifUrl: string | null
  /**
   * Which muscles the body diagram paints, RESOLVED SERVER-SIDE (2026-08-01).
   *
   * The exercise-name → muscle table is a single table on the server; sending the answer rather than
   * the table is what lets the mobile app draw the same diagram as the panel without shipping — and
   * then having to keep in sync — a copy of it. A new exercise added to the table lights up in both
   * clients at once, with no app release.
   *
   * Absent for an exercise the table does not know: the diagram is skipped, the rest of the guide is
   * not. The strings are the diagram's own muscle vocabulary (`chest`, `quadriceps`, …), which is
   * why they are typed loosely here — `client.ts` is a wire contract, not the drawing.
   */
  readonly primaryMuscles?: readonly string[]
  readonly secondaryMuscles?: readonly string[]
}

/**
 * A YouTube watch/share/shorts link → the embeddable player URL, or null if it is not YouTube.
 *
 * Owner, 2026-08-01: *"video için youtube yönlendirmesin, sistem pratik olmuyor."* Leaving the app
 * to watch a fifteen-second form clip loses her place in the programme — on mobile she comes back
 * to a cold start, and on the web she comes back to a second tab. So both clients play it in a
 * popup, and both need to turn the same stored link into the same embed URL: hence one function,
 * here, tested once.
 *
 * `youtube-nocookie.com` is deliberate — it is the same player without the tracking cookie, which
 * is the version we may show a member without asking her for anything.
 */
export function youtubeEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const trimmed = url.trim()
  // The four shapes a trainer actually pastes: watch?v=, youtu.be/, /shorts/, and an /embed/ link
  // somebody already copied out of an embed dialog.
  const m =
    /[?&]v=([A-Za-z0-9_-]{11})/.exec(trimmed) ??
    /youtu\.be\/([A-Za-z0-9_-]{11})/.exec(trimmed) ??
    /\/shorts\/([A-Za-z0-9_-]{11})/.exec(trimmed) ??
    /\/embed\/([A-Za-z0-9_-]{11})/.exec(trimmed)
  if (!m?.[1]) return null
  // `playsinline` matters on iOS: without it the player hijacks the screen into fullscreen, which is
  // the very jump out of context this change exists to remove.
  // SESSİZ + DÖNGÜ (owner, 2026-12-15: *"konuşma olmasın, sadece hareketi göstersin"*). `mute=1` silences any
  // voice-over; `loop=1&playlist=<id>` is YouTube's only way to loop one video. `start`/`end` (seconds) cut a
  // long clip down to the movement — read from the pasted link (`t=`, `start=`, `end=`), so the clip window
  // lives in the same field as the link: no schema change, and a plain link still works.
  const sec = (k: string): number | null => {
    const v = new RegExp(`[?&#]${k}=(\\d+)s?(?:&|$)`).exec(trimmed)?.[1]
    return v ? Number(v) : null
  }
  const start = sec('start') ?? sec('t')
  const end = sec('end')
  const win = `${start !== null ? `&start=${start}` : ''}${end !== null && (start === null || end > start) ? `&end=${end}` : ''}`
  return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&playsinline=1&autoplay=1&mute=1&loop=1&playlist=${m[1]}&modestbranding=1${win}`
}

/**
 * The guide's description carries a convention, not just prose: an optional first line
 * `🎯 Ana: … · İkincil: … · Zayıf: …`, then a blank line, then the movement summary. Both clients
 * render it as a colour-coded target list plus a paragraph, so both must read it the same way —
 * hence one parser (2026-08-01; it lived only in the web dialog before the app grew a guide).
 *
 * No 🎯 line ⇒ the whole description IS the summary. An exercise written before the convention
 * existed still reads correctly; that is the point of parsing rather than requiring.
 */
export function parseGuideTargets(description: string): {
  readonly ana: string | null
  readonly ikincil: string | null
  readonly zayif: string | null
  readonly note: string | null
  readonly summary: string
} {
  const [head, ...rest] = description.split('\n\n')
  const summary = rest.join('\n\n').trim()
  if (!head?.trim().startsWith('🎯')) return { ana: null, ikincil: null, zayif: null, note: null, summary: description.trim() }
  const segs = head.replace('🎯', '').split('·').map((s) => s.trim()).filter(Boolean)
  let ana: string | null = null
  let ikincil: string | null = null
  let zayif: string | null = null
  let note: string | null = null
  for (const s of segs) {
    if (/^Ana\s*:/i.test(s)) ana = s.replace(/^Ana\s*:/i, '').trim()
    else if (/^İkincil\s*:/i.test(s)) ikincil = s.replace(/^İkincil\s*:/i, '').trim()
    else if (/^Zayıf\s*:/i.test(s)) zayif = s.replace(/^Zayıf\s*:/i, '').trim()
    else note = s
  }
  return { ana, ikincil, zayif, note, summary }
}

/** Tips and common mistakes are stored one-per-line; blanks are formatting, not content. */
export function guideLines(s: string): readonly string[] {
  return s.split('\n').map((l) => l.trim()).filter(Boolean)
}

export interface ProgramExercise {
  readonly exerciseId: string
  readonly order: number
  readonly nameTr: string
  readonly videoUrl: string | null
  readonly description: string
  readonly sets: number
  readonly reps: string
  readonly restSeconds: number
  readonly tempo: string
  readonly note: string
  readonly alternativeExerciseId: string | null
}

export interface ProgramDay {
  readonly order: number
  readonly name: string
  readonly exercises: readonly ProgramExercise[]
}

export interface ProgramVersion {
  readonly version: number
  readonly note: string
  readonly days: readonly ProgramDay[]
  readonly publishedAt: number
}

export interface MemberProgram {
  readonly id: string
  readonly title: string
  readonly status: ProgramStatus
  readonly startsOn: string | null
  readonly endsOn: string | null
  readonly currentVersion: number
  readonly versions: readonly ProgramVersion[]
  readonly updatedAt: number
}

// ── Measurements ─────────────────────────────────────────────────────────────────────────────
export interface MemberMeasurement {
  readonly id: string
  readonly takenOn: string // LocalDate
  readonly weightKg: number | null
  readonly fatPercent: number | null
  readonly musclePercent: number | null
  readonly waterPercent: number | null
  readonly bmi: number | null
  readonly bmr: number | null
  readonly visceralFat: number | null
  readonly idealWeightKg?: number | null
  readonly leanMassKg?: number | null
  readonly leanMassPercent?: number | null
  readonly muscleKg?: number | null
  readonly waterKg?: number | null
  readonly fatKg?: number | null
  readonly circumferences: Readonly<Record<string, number>>
  readonly note: string
  readonly recordedAt: number
}

// ── Two readings, side by side ────────────────────────────────────────────────────────────────
//
// What changed between a member's last two measurements. Deliberately WITHOUT a verdict (owner,
// 2026-08-05: "yorumlayacağımız bişey yok"): it reports that muscle went up 1.2 kg, it does not
// congratulate her, and it does not colour weight gain red — a member who put on muscle would be
// told she got worse. The numbers are hers to read.
//
// Computed from the stored readings, not re-read from the PDF: the records are already the truth and
// this way the comparison costs nothing and works for the 57 readings taken before PDFs existed.
export interface MeasurementDeltaRow {
  readonly key: string
  readonly label: string
  readonly unit: 'kg' | '%' | 'cm'
  readonly from: number
  readonly to: number
  readonly diff: number // to − from; sign is the direction, never a judgement
}
export interface MeasurementComparison {
  readonly fromDate: string // LocalDate
  readonly toDate: string
  readonly days: number
  readonly rows: readonly MeasurementDeltaRow[]
}

// Only what a comparison actually needs. Stated structurally so the SAME function serves the phone
// (`MemberMeasurement`, wire shape) and the member web portal (the domain `Measurement`, branded
// timestamps and all) — one implementation, so the two surfaces can never disagree about a number.
export interface MeasurementLike {
  readonly takenOn: string // LocalDate
  readonly weightKg: number | null
  readonly musclePercent: number | null
  readonly waterPercent: number | null
  readonly fatPercent: number | null
  readonly leanMassKg?: number | null
  readonly muscleKg?: number | null
  readonly waterKg?: number | null
  readonly fatKg?: number | null
  readonly circumferences: Readonly<Record<string, number>>
}

const DELTA_METRICS: readonly { key: keyof MeasurementLike; label: string; unit: 'kg' | '%' }[] = [
  { key: 'weightKg', label: 'Kilo', unit: 'kg' },
  { key: 'leanMassKg', label: 'Yağsız kütle', unit: 'kg' },
  { key: 'muscleKg', label: 'Kas', unit: 'kg' },
  { key: 'musclePercent', label: 'Kas oranı', unit: '%' },
  { key: 'waterKg', label: 'Sıvı', unit: 'kg' },
  { key: 'waterPercent', label: 'Sıvı oranı', unit: '%' },
  { key: 'fatKg', label: 'Yağ', unit: 'kg' },
  { key: 'fatPercent', label: 'Yağ oranı', unit: '%' },
]

// Only the DIFFERENCE is rounded — 42 − 40.75 is 1.25, and 0.30000000000000004 kg of muscle is not a
// thing anyone measured. The readings themselves are passed through untouched: the scale printed
// 40.75 kg, so 40.75 kg is what she is shown.
const round1 = (n: number): number => Math.round(n * 10) / 10

export function compareMeasurements(list: readonly MeasurementLike[]): MeasurementComparison | null {
  // Newest first is how the API returns them, but sorting here makes the function safe to call with
  // any order — a comparison that silently ran backwards would invert every sign.
  const sorted = [...list].sort((a, b) => b.takenOn.localeCompare(a.takenOn))
  const to = sorted[0]
  const from = sorted[1]
  if (!to || !from) return null

  const rows: MeasurementDeltaRow[] = []
  for (const m of DELTA_METRICS) {
    const a = from[m.key]
    const b = to[m.key]
    // A field only compares if BOTH readings carry it. A metric that appeared for the first time in
    // the newer reading has no "change" — reporting one against an implied zero would be a lie.
    if (typeof a !== 'number' || typeof b !== 'number') continue
    const diff = round1(b - a)
    if (diff === 0) continue
    rows.push({ key: String(m.key), label: m.label, unit: m.unit, from: a, to: b, diff })
  }
  for (const [key, b] of Object.entries(to.circumferences)) {
    const a = from.circumferences[key]
    if (typeof a !== 'number') continue
    const diff = round1(b - a)
    if (diff === 0) continue
    rows.push({ key: `circ:${key}`, label: key, unit: 'cm', from: a, to: b, diff })
  }
  if (rows.length === 0) return null

  const days = Math.max(0, Math.round((Date.parse(`${to.takenOn}T00:00:00Z`) - Date.parse(`${from.takenOn}T00:00:00Z`)) / 86_400_000))
  return { fromDate: from.takenOn, toDate: to.takenOn, days, rows }
}

// ── Per-exercise feedback ─────────────────────────────────────────────────────────────────────
export interface MemberFeedback {
  readonly id: string
  readonly programId: string
  readonly programVersion: number
  readonly dayOrder: number
  readonly exerciseId: string
  readonly reason: FeedbackReason
  readonly message: string
  readonly trainerReply: string | null
  readonly status: FeedbackStatus
  readonly createdAt: number
  readonly answeredAt: number | null
}

export interface LeaveFeedbackInput {
  readonly programId: string
  readonly programVersion: number
  readonly dayOrder: number
  readonly exerciseId: string
  readonly reason: FeedbackReason
  readonly message: string
}

// ── Progress photos (signed URL minted server-side per read) ──────────────────────────────────
export interface MemberPhoto {
  readonly id: string
  readonly takenOn: string
  readonly angle: PhotoAngle
  readonly url: string // a short-lived signed URL
  readonly note: string
}

// ── Fitness / streak ─────────────────────────────────────────────────────────────────────────
export interface MemberVisit {
  readonly at: number
  readonly branchName: string | null
}
export interface MemberFitness {
  readonly currentStreak: number
  readonly longestStreak: number
  readonly last30Count: number
  readonly visits: readonly MemberVisit[]
}

// ── Inbox / preferences ───────────────────────────────────────────────────────────────────────
export interface InboxItem {
  readonly intentId: string
  readonly subject: string
  readonly body: string
  readonly at: number
  readonly read: boolean
}
export interface NotificationPrefs {
  readonly email: boolean
  readonly sms: boolean
  readonly whatsapp: boolean
  readonly push: boolean
  readonly campaign: boolean
}

// ── Wallet (M3) ───────────────────────────────────────────────────────────────────────────────
export interface WalletPackageLine {
  readonly entitlementId: string
  readonly productName: string
  readonly category: string
  readonly remaining: number | null
  readonly validUntil: number
}
export interface PaymentHistoryItem {
  readonly id: string
  readonly amount: number // kuruş
  readonly method: string
  readonly at: number
  readonly description: string
}
export interface WalletSummary {
  readonly balanceDue: number // kuruş — what she still owes
  readonly packages: readonly WalletPackageLine[]
  readonly history: readonly PaymentHistoryItem[]
}

// ── STORED-VALUE WALLET (Doc 27, v1.27) — distinct from WalletSummary above (which is her ACCOUNT:
//    what she owes + her packages). This is a prepaid balance she loads (virtual POS or at the desk)
//    and spends on retail items (su, çorap, havlu…). Money is integer kuruş; a debit never goes below
//    zero (I-37). ──────────────────────────────────────────────────────────────────────────────
export type WalletTxnKind = 'topup' | 'purchase' | 'refund' | 'adjustment' | 'void'
export interface WalletTxn {
  readonly id: string
  readonly kind: WalletTxnKind
  readonly direction: 'in' | 'out' // in raises the balance, out lowers it
  readonly amount: number // kuruş, always positive — `direction` says the sign
  readonly label: string // ready-to-show Turkish, e.g. "Bakiye yükleme" / "Su"
  readonly at: number
  readonly balanceAfter: number // kuruş
}
export interface StoredWallet {
  readonly balance: number // kuruş
  readonly history: readonly WalletTxn[]
}
export interface RetailItem {
  readonly id: string
  readonly name: string
  readonly priceInKurus: number
  readonly category: string
  readonly stock: number | null // null ⇒ stock not tracked (always buyable)
}

// ── QR check-in token (member displays it; reception scans) ───────────────────────────────────
export interface QrToken {
  readonly token: string
  readonly expiresAt: number
  readonly ttlSeconds: number
}

// ── Auth ──────────────────────────────────────────────────────────────────────────────────────
// The member types her phone; the server derives the synthetic Firebase email from it. The app never
// builds the identifier itself — it asks the API, then signs in with Firebase.
export interface LoginIdentifier {
  readonly email: string
}

// ── Tiny pure helpers (dependency-free, safe in a React Native bundle) ────────────────────────
/** Integer kuruş → a Turkish-lira display string, e.g. 900000 → "9.000 ₺". */
export function formatKurus(kurus: number): string {
  return `${(kurus / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺`
}

// ── DEVAMLILIK ŞERİDİ (v1.31) ───────────────────────────────────────────────────────────────
//
// Her last eight weeks of DOOR check-ins, bucketed per week for the member app's home screen. Pure,
// so the rule that decides whether the strip appears at all is testable — and it is a rule, not a
// styling detail.
//
// A chart of mostly-empty weeks is not neutral. To a member who had a reason the app cannot know —
// illness, a child, a shift pattern — it reads as an accusation, and the app she feels judged by is
// the one she stops opening. So it stays silent until there is a real pattern to show, and it says
// only what she DID. What she missed belongs on the staff screen, where a human can ring her.
//
// This counts CHECK-INS ONLY. Workout ticks are the member's own declaration and are never added to
// an observation (#11) — see `workout.day_completed` in the training module.
export const CONSISTENCY_WEEKS = 8
export const CONSISTENCY_MIN_VISITS = 3
const WEEK_MS = 7 * 86_400_000

/**
 * Visits per week for the last {@link CONSISTENCY_WEEKS} weeks, oldest first — the current week is
 * always the last bar.
 *
 * `null` means "say nothing": fewer than {@link CONSISTENCY_MIN_VISITS} visits in total, or none of
 * them inside the window.
 */
export function weeklyVisitCounts(visitInstants: readonly number[], nowMs: number): readonly number[] | null {
  if (visitInstants.length < CONSISTENCY_MIN_VISITS) return null
  const thisWeek = nowMs - (nowMs % WEEK_MS)
  const buckets = new Array<number>(CONSISTENCY_WEEKS).fill(0)
  for (const at of visitInstants) {
    const weeksAgo = Math.floor((thisWeek - (at - (at % WEEK_MS))) / WEEK_MS)
    if (weeksAgo < 0 || weeksAgo >= CONSISTENCY_WEEKS) continue
    const i = CONSISTENCY_WEEKS - 1 - weeksAgo
    buckets[i] = (buckets[i] ?? 0) + 1
  }
  return buckets.some((n) => n > 0) ? buckets : null
}

// ── ARA DİNLENMESİ KADEMELERİ (OR-119) ──────────────────────────────────────────────────────
//
// Burada, çünkü SORUYU İKİ TARAF DA SORUYOR: plan doğrulaması (sunucu, `identity/domain/working-time`)
// ve haftalık plan editörü (istemci bileşeni, resepsiyon yazarken ipucu görüyor). İkinci bir kopya
// "bu süre için en az kaç dakika mola" sorusuna iki ayrı cevap demek olurdu.
//
// Dosyanın kuralına uyuyor: saf, bağımlılıksız, sayı BİLMİYOR — kademeler `StudioSettings`ten veri
// olarak geliyor (#4). 7 Ekim'de bu fonksiyonu barrel üzerinden istemciye almak canlı build'i
// durdurdu (`firebase-admin` → `Can't resolve 'fs'`); yeri burası.

/** Net çalışma süresine göre en az ne kadar ara dinlenmesi gerekir. `uptoNetMinutes: null` = en üst kademe. */
export interface BreakTier {
  readonly uptoNetMinutes: number | null
  readonly minBreakMinutes: number
}

/**
 * Bu net çalışma için gereken en az ara dinlenmesi.
 *
 * Eşik NET çalışmaya bakar (owner, 2026-10-06). Brüt bulunmaya bakmak farklı bir cevap verebilir:
 * brüt 8:00 + 60 dk mola = net 7:00 → nette "30 dk" kademesi, brütte "60 dk" kademesi.
 */
export function minimumBreakMinutes(netMinutes: number, tiers: readonly BreakTier[]): number {
  for (const t of tiers) {
    if (t.uptoNetMinutes === null || netMinutes <= t.uptoNetMinutes) return t.minBreakMinutes
  }
  // Kademe listesi en üst kademeyi (`null`) taşımıyorsa bilinen bir minimum yok: 0 demek, olmayan
  // bir kuralı uydurmaktan iyidir. Doğrulama yine de kademelerin eksikliğini reddeder.
  return 0
}

// ── Energy (kalori takibi, 2026-10-13) ──────────────────────────────────────────────────────
//
// The member's own daily account of what she burned. Wire form of the `energy` module: every kcal is
// a whole number and an ESTIMATE — the app shows it to the nearest ten, with "yaklaşık".
export type EnergyGoal = 'lose' | 'maintain' | 'gain'
export type CardioMachine = 'treadmill' | 'elliptical' | 'bike' | 'stairs' | 'rower' | 'other'

export interface EnergyProfileWire {
  readonly weightKg: number
  readonly heightCm: number
  readonly birthYear: number
  readonly bodyFatPercent: number | null
  readonly goal: EnergyGoal
  /** 1.9.0 — absent from an older server ⇒ treat as on / shown. */
  readonly mealsEnabled?: boolean
  readonly hideIntake?: boolean
}

export interface EnergyCardioWire {
  readonly id: string
  readonly machine: CardioMachine
  readonly minutes: number
  readonly distanceKm: number | null
  readonly displayedKcal: number | null
  readonly source: 'photo' | 'manual'
  readonly kcal: number
}

export interface EnergyWorkoutWire {
  readonly workoutLogId: string
  readonly label: string
  readonly minutes: number
  /** `true` ⇒ our estimate from the programme; `false` ⇒ she corrected it. */
  readonly estimated: boolean
  readonly kcal: number
}

export interface EnergyDayWire {
  readonly date: string
  readonly basalKcal: number
  readonly steps: { readonly count: number; readonly kcal: number } | null
  readonly workouts: readonly EnergyWorkoutWire[]
  readonly cardio: readonly EnergyCardioWire[]
  readonly stepsKcal: number
  readonly workoutKcal: number
  readonly cardioKcal: number
  readonly activeKcal: number
  readonly totalKcal: number
  /** Today and the last seven days can still be written; older days are read-only. */
  readonly editable: boolean
  /** 1.9.0. ABSENT from a server older than 1.9.0 — read with `?? []` / `?? 0`. */
  readonly meals?: readonly EnergyMealWire[]
  /** What she ate. `null` when she chose "Rakamları gizle": the server never sends the figure. */
  readonly intakeKcal?: number | null
}

// ── Meals (1.9.0, owner 2026-10-14) ─────────────────────────────────────────────────────────
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type MealPortion = 'small' | 'normal' | 'large'
export interface EnergyMealItemWire {
  readonly name: string
  readonly portion: MealPortion
  /**
   * Estimate for a normal portion; the app re-prices locally when she changes the portion. `null`
   * under "Rakamları gizle" — and an edit sends `null` back for a line it did not re-read, which the
   * server fills from the stored line.
   */
  readonly kcalNormal: number | null
  /** `null` under "Rakamları gizle". */
  readonly kcal: number | null
}
export interface EnergyMealWire {
  readonly id: string
  readonly slot: MealSlot
  readonly source: 'photo' | 'text'
  readonly items: readonly EnergyMealItemWire[]
  /** `null` under "Rakamları gizle". */
  readonly kcal: number | null
  /** Instant, ms — the time she recorded it. */
  readonly loggedAt: number
}
/** A plate read (or a sentence understood) — a PROPOSAL; nothing is saved until she confirms. */
export type EnergyMealReadResult =
  | { readonly ok: true; readonly value: { readonly items: readonly { readonly name: string; readonly kcalNormal: number }[] } }
  | { readonly ok: false; readonly error: ApiError }
/** Portion factors — the server prices with the same ones; the app uses them only to preview. */
export const MEAL_PORTION_FACTOR: Readonly<Record<MealPortion, number>> = { small: 0.6, normal: 1, large: 1.5 }

/** What the wizard can fill in for her before she types anything. Every field may be absent. */
export interface EnergyPrefill {
  readonly weightKg: number | null
  readonly heightCm: number | null
  readonly birthYear: number | null
  readonly bodyFatPercent: number | null
  /** The studio measurement the weight and fat came from, `YYYY-MM-DD`. `null` ⇒ nothing to say. */
  readonly measuredOn: string | null
}

export type EnergyState =
  | { readonly started: false; readonly prefill: EnergyPrefill }
  | {
      readonly started: true
      readonly today: string
      readonly profile: EnergyProfileWire
      /** Newest first. Starts at today; never earlier than the day she began. */
      readonly days: readonly EnergyDayWire[]
    }

/** A photo of a machine's screen: read and ADDED in one step — she is not asked to confirm. */
export type EnergyPhotoResult =
  | { readonly ok: true; readonly value: { readonly added: EnergyCardioWire; readonly state: EnergyState } }
  | { readonly ok: false; readonly error: ApiError }
