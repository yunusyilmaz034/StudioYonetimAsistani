import { localDateAt, type Instant } from '../../../shared'

// ── STÜDYO AÇIK MI? (owner, 2026-12-04) ─────────────────────────────────────────────────────
//
// *"Turnike açıldığı zaman ve kapandığında aslında biz biliyoruz ki dükkan açıldı ve kapandı."*
//
// Ölçüldü (3–4 Aralık): turnike ekranları her ~25 sn'de bir kod istiyor ve her istekte cihaz kaydının
// `lastSeenAt`'i zaten yazılıyor. Akşam 21:03'te sinyal kesildi, sabah 09:59'da geri geldi; arada
// SIFIR istek. Yani stüdyo kapanırken turnikeler kapatılıyor — bu bilgi için kimsenin düğmeye
// basması gerekmiyor.
//
// BİLEREK `branch.isOpen`'a BAĞLI DEĞİL. O alan girişin KİLİDİ (`branch_not_open`): turnikenin
// sessizliğine bağlansaydı, iki dakikalık bir internet kesintisi üyeleri kapıda bırakırdı. Bu
// yalnızca bir GÖSTERGE: okur, hiçbir şeyi açıp kapatmaz, olay yazmaz.
//
// Bir gözlem değil, çıkarımdır: "sinyal yok" = "kapalı" çoğu zaman doğru, internet koptuğunda yanlış.
// Bu yüzden hiçbir kayda "kapandı" diye geçmiyor — yalnızca ekranda gösteriliyor.

/** Bu kadar süre sinyal gelmezse "kapalı" sayılır. Cihaz ~25 sn'de bir konuşuyor; 5 dk = ~12 kaçırılmış istek. */
export const DEVICE_OFFLINE_AFTER_MS = 5 * 60 * 1000

/**
 * Bu kadar uzun bir sessizlikten sonra gelen ilk sinyal YENİ BİR AÇILIŞTIR. Daha kısa bir kesinti
 * (internet, cihazın yeniden başlaması) açılış saatini sıfırlamaz — 15:00'teki 20 dakikalık kopukluk
 * "açılış 15:20" yazdırmasın. Gece arası ~13 saat; üç saat ikisini rahatça ayırıyor.
 */
export const NEW_OPENING_AFTER_MS = 3 * 60 * 60 * 1000

/** Bir kod isteğinde cihazın yeni `onlineSince` değeri. Saf: zamanı dışarıdan alır. */
export function nextOnlineSince(lastSeenAt: Instant | null, onlineSince: Instant | null | undefined, now: Instant): Instant {
  if (lastSeenAt === null || now - lastSeenAt > NEW_OPENING_AFTER_MS) return now
  return onlineSince ?? now
}

export interface DeviceSignal {
  readonly active: boolean
  readonly lastSeenAt: Instant | null
  readonly onlineSince?: Instant | null
}

export type StudioOpenState =
  /** En az bir turnike son 5 dakikada konuştu. `openedAt` bugünün açılışı (bilinmiyorsa null). */
  | { readonly open: true; readonly openedAt: Instant | null }
  /** Hiçbiri konuşmuyor. Bugün açılıp kapandıysa iki saat de var; bugün hiç açılmadıysa ikisi de null. */
  | { readonly open: false; readonly openedAt: Instant | null; readonly closedAt: Instant | null }

/**
 * Stüdyonun şu anki durumu, aktif turnikelerin sinyalinden.
 *
 * Açılış = bugün açılan cihazların en erkeni. Kapanış = en son susan cihazın son sinyali. Saatler
 * yalnızca BUGÜNE aitse verilir: dün akşamın 21:03'ü bu sabah "kapanış 21:03" diye okunmasın.
 */
export function studioOpenState(devices: readonly DeviceSignal[], now: Instant, utcOffsetMinutes: number): StudioOpenState {
  const today = localDateAt(now, utcOffsetMinutes)
  const isToday = (t: Instant | null | undefined): t is Instant => t != null && localDateAt(t, utcOffsetMinutes) === today
  const live = devices.filter((d) => d.active && d.lastSeenAt !== null)

  const openings = live.map((d) => d.onlineSince).filter(isToday)
  const openedAt = openings.length > 0 ? (Math.min(...openings) as Instant) : null

  const online = live.some((d) => now - (d.lastSeenAt as Instant) <= DEVICE_OFFLINE_AFTER_MS)
  if (online) return { open: true, openedAt }

  const lastSeen = live.map((d) => d.lastSeenAt as Instant)
  const closedAt = lastSeen.length > 0 ? (Math.max(...lastSeen) as Instant) : null
  return isToday(closedAt) && openedAt !== null
    ? { open: false, openedAt, closedAt }
    : { open: false, openedAt: null, closedAt: null }
}
