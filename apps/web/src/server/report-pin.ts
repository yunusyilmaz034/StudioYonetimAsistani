import { createHmac, timingSafeEqual } from 'node:crypto'

import { cookies } from 'next/headers'

import { adminAuth, adminDb } from './firebase-admin'
import { qrSigningSecret } from './secrets'

// ── RAPOR PIN'İ (owner, 2026-09-30) ─────────────────────────────────────────────────────────
//
// *"Rapor ekranını şifreli açmamız mümkün mü? Bu rol admin açık bırakıyor, resepsiyondaki biri de
// görebiliyor, görmesini istemiyorum."*
//
// Önce ölçüldü: resepsiyonun KENDİ hesabı `/reports`'u zaten açamıyor — ne ekran ne de veri; hem
// `permissions.ts` hem `loadReportAction` owner şartı koyuyor. Yani korunan şey rol değil, **açık
// bırakılmış owner oturumu**: makinenin başına geçen bir başkası.
//
// Bu yüzden ikinci bir kapı gerekiyor ve bu kapı bir SIRRA dayanıyor. İki şeyi birden karşılaması
// gerekti:
//
//   · **Sır, panelde hiçbir zaman GÖSTERİLMEZ.** Ayarlarda yalnızca "değiştir" var. Owner: *"eskisini
//     söylemesin; biri değiştirirse zaten bilgi okunmuş demektir, o ayrı bir mesele."*
//   · **Sır, resepsiyonun okuyabileceği bir yerde DURAMAZ.** Bu, sistemin gerçek bir açığıydı:
//     `firestore.rules`'un son kuralı `desk()`e (owner + resepsiyon) bütün koleksiyonları okutuyor
//     ve `settings` sunucuya-özel listede DEĞİLDİ. PIN'in özetini oraya koysaydık, tam da
//     engellemek istediğimiz kişi onu veritabanından okur ve altı haneyi saniyeler içinde denerdi.
//     Bu yüzden `secrets` diye ayrı bir koleksiyon açıldı ve listeye eklendi (`devices` neden orada
//     ise aynı sebep: içinde bir `secretHash` var).
//
// Özet HMAC ile alınıyor, düz sha256 ile değil: altı hane bir sözlük kadar küçüktür, ve anahtarsız
// bir özet sızdığında saniyeler içinde geri çözülür. Anahtar olarak QR imza sırrı kullanılıyor —
// yeni bir üretim sırrı tanımlamamak için — ama alan ayrımı (`::report-pin`) ile, yani aynı
// anahtardan üretilen iki özet birbirinin yerine kullanılamaz.

const COL = 'secrets'

// ── İKİ KİLİT, AYNI MEKANİZMA (owner, 2026-12-01) ───────────────────────────────────────────
//
// *"Buraları da resepsiyon şifreli olarak görsün, onun da şifresi ayrı olsun … adı Resepsiyon
// Special olsun."* İkinci bir sır, birincinin AYNISI: aynı koleksiyon, aynı HMAC, aynı imzalı çerez,
// aynı on beş dakika — ama ayrı belge, ayrı çerez, ayrı alan ayrımı. Biri ötekini AÇMAZ: rapor PIN'ini
// bilen panodaki para kutularını görmez, Resepsiyon Special'ı bilen raporları görmez. Yeni bir kilit
// gerekirse buraya bir satır eklenir; kilit başına yeni kod yazılmaz.
export type PinKind = 'report' | 'desk'

interface PinSpec {
  readonly doc: string
  readonly cookie: string
  readonly domain: string
  /** Açılış PIN'i. Owner'ın verdiği değer; panelde HİÇBİR YERDE gösterilmiyor, yalnızca değiştiriliyor. */
  readonly bootstrap: string
  /** E-postada ve ayarlarda geçen ad. */
  readonly label: string
  /** Kilidin açık kaldığı süre. Kısa: masadan kalkıldığında ekran kendiliğinden kapansın. */
  readonly unlockMs: number
}

const PINS: Record<PinKind, PinSpec> = {
  report: { doc: 'reportPin', cookie: 'report_unlock', domain: '::report-pin', bootstrap: '156211', label: 'Rapor PIN’i', unlockMs: 15 * 60 * 1000 },
  // Panodaki para/üye sayısı kutuları ve Üyeler listesi (owner, 2026-12-01). Açılış değeri owner'ın:
  // "şu anda default olarak 112233 koy, sonra değiştiririz".
  // 5 dakika (owner, 2026-12-02: "15 dk çokmuş, onu 5 dk indir") — masada bakılıp geçilen rakamlar.
  desk: { doc: 'deskPin', cookie: 'desk_unlock', domain: '::desk-pin', bootstrap: '112233', label: 'Resepsiyon Special', unlockMs: 5 * 60 * 1000 },
}

const key = (kind: PinKind): string => `${qrSigningSecret()}${PINS[kind].domain}`

function hash(kind: PinKind, pin: string): string {
  return createHmac('sha256', key(kind)).update(pin).digest('hex')
}

/** Sabit süreli karşılaştırma: farkın NEREDE olduğunu zamanlamayla sızdırmamak için. */
function same(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

const ref = (kind: PinKind, studioId: string) => adminDb().collection(`studios/${studioId}/${COL}`).doc(PINS[kind].doc)

/**
 * Kayıtlı özet — hiç değiştirilmemişse açılış PIN'inin özeti.
 *
 * Açılış değeri belgeye ÖNCEDEN yazılmıyor: yazılsaydı "hiç değiştirilmedi" ile "değiştirildi ve
 * tesadüfen aynı" ayırt edilemezdi, ve ayarlar ekranının "bu PIN hiç değiştirilmedi" uyarısı
 * yalan söylerdi.
 */
async function storedHash(kind: PinKind, studioId: string): Promise<{ hash: string; varsayilan: boolean }> {
  const snap = await ref(kind, studioId).get()
  const h = snap.data()?.hash
  return typeof h === 'string' && h.length > 0
    ? { hash: h, varsayilan: false }
    : { hash: hash(kind, PINS[kind].bootstrap), varsayilan: true }
}

export async function pinIsDefault(kind: PinKind, studioId: string): Promise<boolean> {
  return (await storedHash(kind, studioId)).varsayilan
}

export async function verifyPin(kind: PinKind, studioId: string, pin: string): Promise<boolean> {
  const { hash: stored } = await storedHash(kind, studioId)
  return same(hash(kind, pin.trim()), stored)
}

// ── Kilit çerezi ────────────────────────────────────────────────────────────────────────────
//
// Sunucuda oturum tablosu tutulmuyor: çerezin kendisi imzalı. İçinde bitiş anı ve o anın imzası
// var, yani tarayıcıda uzatılamaz. Kime ait olduğu da imzaya giriyor — bir çerez başka bir
// kullanıcıya taşınamaz.

const sign = (kind: PinKind, studioId: string, uid: string, exp: number): string =>
  createHmac('sha256', key(kind)).update(`${studioId}|${uid}|${exp}`).digest('hex')

export async function unlockPin(kind: PinKind, studioId: string, uid: string): Promise<void> {
  const exp = Date.now() + PINS[kind].unlockMs
  const store = await cookies()
  store.set(PINS[kind].cookie, `${exp}.${sign(kind, studioId, uid, exp)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(PINS[kind].unlockMs / 1000),
  })
}

export async function pinUnlocked(kind: PinKind, studioId: string, uid: string): Promise<boolean> {
  const raw = (await cookies()).get(PINS[kind].cookie)?.value ?? ''
  const [expRaw, sig] = raw.split('.')
  const exp = Number(expRaw)
  if (!sig || !Number.isFinite(exp) || exp < Date.now()) return false
  return same(sig, sign(kind, studioId, uid, exp))
}

export async function lockPin(kind: PinKind): Promise<void> {
  ;(await cookies()).delete(PINS[kind].cookie)
}

// Rapor PIN'inin eski adları — raporlar, kasa ve fatura ekranı bunları çağırıyor.
export const reportPinIsDefault = (studioId: string) => pinIsDefault('report', studioId)
export const verifyReportPin = (studioId: string, pin: string) => verifyPin('report', studioId, pin)
export const unlockReports = (studioId: string, uid: string) => unlockPin('report', studioId, uid)
export const reportsUnlocked = (studioId: string, uid: string) => pinUnlocked('report', studioId, uid)
export const lockReports = () => lockPin('report')

// ── Değiştirme, ve değiştirildiğinin KAYDI ──────────────────────────────────────────────────
//
// Owner: *"değişince bunu mail olarak at, logu tutulsun."* İkisi birden yapılıyor — biri anlık
// haber, öteki kalıcı iz. E-posta gönderilemezse değişiklik yine de geçerli: bir bildirim yolu
// çalışmıyor diye owner'ı kendi PIN'ini değiştiremez hale getirmek, çözdüğünden büyük bir sorun
// yaratır. Ama gönderilemediği loga yazılıyor.

export async function changePin(
  kind: PinKind,
  studioId: string,
  uid: string,
  current: string,
  next: string,
): Promise<{ ok: true } | { ok: false; code: 'wrong_pin' | 'weak_pin' }> {
  if (!(await verifyPin(kind, studioId, current))) return { ok: false, code: 'wrong_pin' }
  const yeni = next.trim()
  // Altı hane, sadece rakam. Daha kısası ezberlenmez değil, denenebilir olur.
  if (!/^\d{6}$/.test(yeni)) return { ok: false, code: 'weak_pin' }

  const at = Date.now()
  await ref(kind, studioId).set({ hash: hash(kind, yeni), updatedAt: at, updatedBy: uid }, { merge: true })
  // Kalıcı iz. PIN'in kendisi DEĞİL — yalnızca ne zaman ve kim tarafından değiştirildiği
  // (ayarlar günlüğünün kuralı: alan adı yazılır, değeri asla).
  await ref(kind, studioId).collection('changes').doc(String(at)).set({ at, by: uid })

  let mailed = false
  try {
    const user = await adminAuth().getUser(uid)
    if (user.email) {
      await sendChangedEmail(user.email, at, PINS[kind].label)
      mailed = true
    }
  } catch {
    // yutulmuyor — aşağıya yazılıyor
  }
  if (!mailed) await ref(kind, studioId).collection('changes').doc(String(at)).set({ mailed: false }, { merge: true })

  return { ok: true }
}

async function sendChangedEmail(to: string, at: number, label: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!apiKey || !from) throw new Error('email transport not configured')
  const ne = new Date(at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `${label} değiştirildi`,
      // PIN'in kendisi e-postaya KONMUYOR. Bir sırrı gizlemek için kurulan şeyin o sırrı
      // postayla yollaması, kilidi takıp anahtarı kapının üstüne bırakmaktır.
      html: `<p>Merhaba,</p>
        <p>Panelin <strong>${label}</strong> şifresi <strong>${ne}</strong> tarihinde değiştirildi.</p>
        <p>Bunu sen yaptıysan yapacak bir şey yok. <strong>Sen yapmadıysan</strong>, PIN'i bilen
        biri panelde açık bir oturuma ulaşmış demektir: panel şifreni değiştir ve bu şifreyi yeniden
        belirle.</p>
        <p style="color:#888;font-size:13px">Bu e-posta PIN'in kendisini içermez.</p>`,
    }),
  })
}

export const changeReportPin = (studioId: string, uid: string, current: string, next: string) =>
  changePin('report', studioId, uid, current, next)
