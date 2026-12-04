import {
  instant,
  ok,
  err,
  type BranchId,
  type DeviceId,
  type DomainError,
  type Instant,
  type MemberId,
  type Result,
  type StaffUserId,
  type TenantContext,
} from '../../../shared'
import { decideOpenTurnstileManually, decideRedeemTurnstileCode, decideRefuseEntry } from '../domain/decide'
import type { DeviceTelemetry, TurnstileCode, TurnstileDirection } from '../domain/types'
import { decideContext } from './context'
import type { CheckinDeps, StaffCrossingPort, StaffCrossingSummary } from './ports'
import { available, entriesUsed, type Entitlement } from '../../entitlements'
import { entryRefusalReason, type EntryRight } from '../domain/entry-gate'
import { decideTurnstileReopen } from '../domain/reopen'
import { nextOnlineSince } from '../domain/open-state'
import { EARLY_ARRIVAL_MS, commitCheckIn, prepareCheckIn } from './checkin'

// ── TURNSTILE (v1.33) ────────────────────────────────────────────────────────────────────────
//
// The device shows a rotating code; the member scans it with her phone; the app asks us whether the
// arm may turn. Three things are worth knowing before touching this file.
//
// 1. IT PRODUCES `member.checked_in`, NOT A NEW EVENT. The architecture said so in 2026: "a reception
//    tap, a QR scan, and a 2027 turnstile all emit `member.checked_in` — `method` is metadata"
//    (AD-18). The producer never appears in the event type. `method: 'device'` has existed, unused,
//    since the first commit; today it starts being used.
//
// 2. THE DEVICE IS A PRINCIPAL (#5). It holds its own id and secret and the check-in carries
//    `actor: { type: 'device' }`. When the log says the door opened at 07:14 it names the door, not
//    whichever receptionist was signed in. This could not have been retrofitted.
//
// 3. THE SCREEN IS PUBLIC. Every rule in `decideRedeemTurnstileCode` exists because a code in a
//    corridor can be photographed: short life, single use, bound to one device.

/** How long a code on the screen is worth anything. Short enough that a photograph is useless. */
export const TURNSTILE_CODE_TTL_MS = 45_000

/**
 * Mint the next code for a device's screen.
 *
 * Called by the device itself, every few seconds. Six digits: the member scans it, so it never has
 * to be typed, but it stays short enough for a small screen to render legibly at a glance.
 *
 * `randomDigits` is passed IN rather than generated here — the domain layer forbids `Math.random`
 * for the reason it forbids clocks, and a code generator that cannot be seeded cannot be tested.
 */
export async function issueTurnstileCode(
  deps: CheckinDeps,
  ctx: TenantContext,
  deviceId: DeviceId,
  randomDigits: string,
  /** Firmware v1.4+ ölçümü; eski firmware göndermez (`null`). */
  telemetry: DeviceTelemetry | null = null,
): Promise<Result<{ code: string; expiresAt: Instant }, DomainError>> {
  const device = await deps.repo.getDevice(ctx, deviceId)
  if (!device || !device.active) return err({ code: 'qr_invalid' })

  const now = deps.clock.now()
  const code: TurnstileCode = {
    code: randomDigits,
    deviceId: device.id,
    studioId: ctx.studioId,
    branchId: device.branchId,
    issuedAt: now,
    expiresAt: instant(now + TURNSTILE_CODE_TTL_MS),
    usedBy: null,
    usedAt: null,
    usedByKind: null,
  }
  await deps.repo.saveTurnstileCode(ctx, code)
  // Touching `lastSeenAt` on every mint is what makes the panel's "is the door alive" honest: the
  // device asks for a code every few seconds, so silence means silence.
  // `currentCode`: ekrandaki kod artık bu. Bir öncekini okutan üyeyi cihaz göremez — sunucu bunu bilsin diye
  // (2026-09-14, "hoş geldin dedi kol dönmedi").
  await deps.repo.saveDevice(ctx, {
    ...device,
    // Açılış saati (owner, 2026-12-04): uzun sessizlikten sonraki ilk istek yeni bir açılıştır. Ayrı yazım yok.
    onlineSince: nextOnlineSince(device.lastSeenAt, device.onlineSince, now),
    lastSeenAt: now,
    currentCode: code.code,
    // Ölçüm ayrı bir yazım değil: cihaz kaydı zaten her kod isteğinde yazılıyor.
    ...(telemetry ? { telemetry: { ...telemetry, at: now } } : {}),
  })
  return ok({ code: code.code, expiresAt: code.expiresAt })
}

export interface CrossTurnstileInput {
  readonly memberId: MemberId
  readonly code: string
  /** What the arm reported, when the direction wire is connected. `null` ⇒ infer from presence. */
  readonly reportedDirection: TurnstileDirection
}

export interface CrossTurnstileResult {
  readonly direction: 'in' | 'out'
  readonly deviceId: DeviceId
  readonly branchId: BranchId
}

/**
 * The member scanned the screen. May the arm turn?
 *
 * ORDER MATTERS HERE — and it changed on 2026-08-29.
 *
 * The code used to be spent BEFORE the check-in was decided, so that two phones on one screen could
 * never both win. But a check-in can be REFUSED — the double-scan guard, a closed branch, a full
 * room — and when it was, the code was already gone: the device saw `crossed`, the arm turned, the
 * screen said "Hoş geldin", and nothing was recorded. The member's app said the code was invalid
 * while the door stood open. A door that opens without a record is how occupancy drifts, quietly.
 *
 * The order is now: DECIDE (reads only) → spend the code → WRITE. A refusal now costs nothing: the
 * code is untouched, the arm does not move, and the member can simply scan again. The race is still
 * closed, because spending is still one transaction with one winner — two phones both pass the
 * decision, then exactly one of them consumes.
 *
 * The check-in itself goes through `recordCheckIn`, the same path reception and the kiosk use. One
 * arithmetic for occupancy, one debounce, one set of invariants — a second door into the same room,
 * never a second room.
 */
export async function crossTurnstile(
  deps: CheckinDeps,
  ctx: TenantContext,
  input: CrossTurnstileInput,
): Promise<Result<CrossTurnstileResult, DomainError>> {
  const now = deps.clock.now()
  const dctx = decideContext(deps, ctx, { now, commandId: null })

  const code = await deps.repo.getTurnstileCode(ctx, input.code)
  const device = code ? await deps.repo.getDevice(ctx, code.deviceId) : null
  const presence = await deps.repo.getPresence(ctx, input.memberId)

  const decided = decideRedeemTurnstileCode(dctx, {
    code,
    device,
    reportedDirection: input.reportedDirection,
    presence,
  })
  if (!decided.ok) return decided

  // ── 0. CANLI PAKET VAR MI? (owner, 2026-08-31) ─────────────────────────────────────────────
  //
  // *"Paketi olmayan pasif sayılsın."* Kol, paketi bitmiş üyeye dönmez; ekran resepsiyona yönlendirir.
  //
  // ÜÇ ŞEY BİLEREK BÖYLE:
  //
  // 1. SADECE GİRİŞTE. Çıkışta asla sorulmaz. İçeride olan biri paketi bittiği için içeride
  //    kalamaz — o bir kural değil, bir arızadır. Ayrıca ders sırasında süresi dolan üye tam da
  //    çıkarken kapıya takılırdı.
  //
  // 2. SADECE TURNİKEDE. Resepsiyon ve kiosk aynı kontrolden geçmez: paketi olmayan üye ödemeye,
  //    konuşmaya, bakmaya gelmiş olabilir ve insan karar verir. Kapı karar veremez, o yüzden
  //    kapı hayır der. `recordCheckIn` bilerek dokunulmadan bırakıldı.
  //
  // 3. GEÇERLİLİK PENCERESİ DE SAYILIR. `listActiveByMember` yalnızca `status === 'active'` bakar;
  //    ileri tarihli bir paket (7 Eylül'de başlayan) bugün canlı DEĞİLDİR ve bugün kapıyı açmaz.
  if (decided.value.direction === 'in') {
    const paketler = await deps.entries.listActiveByMember(ctx, input.memberId)
    const haklar = paketler.filter((e) => e.validFrom <= now && now < e.validUntil).map(girisHakki)
    let sebep = entryRefusalReason(haklar)
    // HAK BİTTİ AMA BUGÜN DERSİ VAR (owner, 2026-09-14 · OR-78): derse gelen üye kapıda kalmaz. Soru
    // YALNIZCA ret yolunda soruluyor — normal bir girişte fazladan okuma yapılmıyor ki kapı hızlı kalsın.
    //
    // OR-121 (2026-10-08): ders paketi olan üye için bu artık ret yolu değil, GİRİŞİN KENDİSİ — kapıyı
    // paketi değil dersinin saati açar (başlamasına en fazla `EARLY_ARRIVAL_MS` kala, bitene kadar).
    // Fitness üyesi hâlâ bu okumayı yapmıyor.
    if (
      sebep !== null &&
      sebep !== 'no_active_membership' &&
      (await deps.classes.hasClassAround(ctx, input.memberId, now, EARLY_ARRIVAL_MS))
    ) {
      sebep = null
    }
    if (sebep !== null) {
      // RET YAZILIYOR (owner, 2026-09-08). Eskiden burada yalnızca `err` dönülüyordu ve kapıda
      // kalan üye hiçbir yere kaydedilmiyordu — resepsiyon görmüyor, owner görmüyor, ertesi gün
      // kimse aramıyordu. Durum değişmediği için yazılacak bir state yok; olayı cihazın
      // `lastSeenAt` dokunuşuyla aynı işlemde ekliyoruz (#1 bozulmuyor: state ve olay birlikte).
      if (device) {
        await deps.repo.saveDeviceWithEvents(
          ctx,
          { ...device, lastSeenAt: now },
          decideRefuseEntry(dctx, input.memberId, device.id, decided.value.branchId, sebep),
        )
      }
      // Üyeye ve kapı ekranına TEK cümle: "resepsiyona uğrayın". Sebebin ayrıntısı (dersler bitti, giriş hakkı
      // bitti) olayda ve owner'ın panosunda — ekran firmware'i yalnızca "reddedildi"yi tanıyor.
      return err({ code: 'no_active_membership' })
    }
  }

  // ── 1. KARAR — yalnızca okur. Reddedilirse kod harcanmaz, kol dönmez.
  const prepared = await prepareCheckIn(deps, ctx, {
    memberId: input.memberId,
    branchId: decided.value.branchId,
    method: 'device',
    occurredAt: now,
    commandId: null,
    // HESAPLANAN YÖN KULLANILIYOR (2026-08-29). Buraya kadar `decideRedeemTurnstileCode` yönü
    // zaten belirledi: kolun raporu → ekranın tarafı → mevcut duruma bakarak çıkarım. Eskiden o
    // sonuç ATILIYOR, yalnızca `reportedDirection` geçiliyordu — o da null olduğu için `device.side`
    // hiç işe yaramıyordu ve yön yine tahminden çıkıyordu. Girişten okutan üye "çıkış yaptı"
    // görüyordu; kayıtlar `out → in → out → in` diye sırayla gidiyordu, çünkü tahmin ediliyordu.
    direction: decided.value.direction,
    // Ama koruma AÇIK kalıyor: ekranın tarafı bir olgu, bilinçli bir eylem değil. Kolun kendi teli
    // bağlandığında (o gerçekten bir bildirim) koruma kalkar.
    directionAsserted: input.reportedDirection !== null,
    // KOL FİZİKSEL (owner, 2026-09-14 · OR-75): yandan geçmiş, elektrik kesikken girmiş biri
    // "içeride görünmüyor" diye çıkışta kalmaz; kaydın uyuşmadığı kendi olayıyla yazılır.
    atTurnstile: true,
  })
  if (!prepared.ok) {
    // KOL DÖNMEDİ, TEKRAR OKUTTU (owner, 2026-09-14 · OR-79). Çift-okuma koruması reddettiyse ve son geçiş bu
    // yönde, turnikeden, 45 sn içinde ve henüz tekrar açılmamışsa: kol BİR KEZ daha açılır, yeni giriş yazılmaz.
    // Son geçişler yalnızca RET yolunda okunuyor — normal bir geçişte fazladan okuma yok.
    const koruma = ['checkin_too_soon', 'already_inside', 'already_outside'].includes(prepared.error.code)
    const tekrar = koruma
      ? decideTurnstileReopen(
          dctx,
          {
            memberId: input.memberId,
            branchId: decided.value.branchId,
            deviceId: decided.value.deviceId,
            direction: decided.value.direction,
          },
          await deps.repo.listCheckInsByMember(ctx, input.memberId, instant(now - 5 * 60_000)),
        )
      : null
    if (!tekrar) return prepared
    // Kod harcanır ki cihaz "geçti"yi görsün ve kolu çevirsin — tek işlem, tek kazanan.
    const kazandi = await deps.repo.consumeTurnstileCode(ctx, input.code, input.memberId, now)
    if (!kazandi) return err({ code: 'qr_used' })
    await deps.repo.markCheckInReopened(ctx, tekrar.checkIn, tekrar.events)
    return ok({ direction: decided.value.direction, deviceId: decided.value.deviceId, branchId: decided.value.branchId })
  }

  // ── 2. KODU TÜKET — tek işlem, tek kazanan. Aynı ekranı aynı saniyede okutan iki telefondan
  // biri geçer, diğeri `qr_used` alır.
  const won = await deps.repo.consumeTurnstileCode(ctx, input.code, input.memberId, now)
  if (!won) return err({ code: 'qr_used' })

  // ── 3. YAZ — bu noktadan sonra geçiş kesin: kod bizim, karar verilmiş.
  const recorded = await commitCheckIn(deps, ctx, prepared.value)

  return ok({
    direction: recorded.direction,
    deviceId: decided.value.deviceId,
    branchId: decided.value.branchId,
  })
}

// ── PERSONEL TURNİKEDEN GEÇİYOR (owner, 2026-09-13 · OR-74) ────────────────────────────────
//
// *"Eğitmenlerin gün içinde ilk QR okutması mesai başlangıcı, son okutması mesai çıkışı sayılsın."*
//
// Eğitmenlerin üye kaydı yok ve OLMAMALI: personel doluluğa ve yoklamaya karışırsa ikisi de kalıcı
// olarak bozulur. Bu yüzden bu yol `recordCheckIn`e HİÇ uğramıyor — `member.checked_in` yazılmaz,
// varlık kaydı değişmez, paket sorulmaz. Ortak olan tek şey KOD: aynı ekran, aynı tek kullanım,
// aynı süre. Kod `usedByKind: 'staff'` ile harcanır; ekran karşılamayı `/staff`ten okur.
//
// Sıra üye geçişindekiyle aynı: KARAR (yalnızca okur) → kodu harca → YAZ.

export interface StaffCrossTurnstileResult {
  readonly direction: 'in' | 'out' | null
  readonly deviceId: DeviceId
  readonly shiftStarted: boolean
  readonly shiftStartedAt: Instant
}

export async function staffCrossTurnstile<P extends StaffCrossingSummary>(
  deps: CheckinDeps & { readonly staffCrossing: StaffCrossingPort<P> },
  ctx: TenantContext,
  input: { readonly staffUserId: StaffUserId; readonly code: string; readonly reportedDirection: TurnstileDirection },
): Promise<Result<StaffCrossTurnstileResult, DomainError>> {
  const now = deps.clock.now()
  const dctx = decideContext(deps, ctx, { now, commandId: null })

  const code = await deps.repo.getTurnstileCode(ctx, input.code)
  const device = code ? await deps.repo.getDevice(ctx, code.deviceId) : null

  // Kodun geçerliliği üyeninkiyle AYNI kurallardan geçer. `presence: null` verilir çünkü personelin
  // varlık kaydı yok — ve oradan çıkan tahmini yön AŞAĞIDA kullanılmıyor.
  const decided = decideRedeemTurnstileCode(dctx, { code, device, reportedDirection: input.reportedDirection, presence: null })
  if (!decided.ok) return decided

  // Yön yalnızca BİLİNİYORSA yazılır: kolun raporu ya da ekranın tarafı. Tek ekranlı bir kapıda
  // personelin yönü bilinmez, ve tahmin gözlem diye yazılmaz (#11).
  const direction = input.reportedDirection ?? device?.side ?? null

  // ── 1. KARAR — yalnızca okur.
  const prepared = await deps.staffCrossing.prepare(ctx, {
    staffUserId: input.staffUserId,
    deviceId: decided.value.deviceId,
    branchId: decided.value.branchId,
    direction,
  })
  if (!prepared.ok) return prepared

  // ── 2. KODU HARCA — tek işlem, tek kazanan.
  const won = await deps.repo.consumeTurnstileCode(ctx, input.code, input.staffUserId as unknown as MemberId, now, 'staff')
  if (!won) return err({ code: 'qr_used' })

  // ── 3. YAZ.
  await deps.staffCrossing.commit(ctx, prepared.value)
  return ok({
    direction,
    deviceId: decided.value.deviceId,
    shiftStarted: prepared.value.shiftStarted,
    shiftStartedAt: prepared.value.shiftStartedAt,
  })
}

/**
 * Reception opens the arm by hand — a guest, a Multisport visitor, a member whose phone is dead.
 *
 * It records NOTHING about a member, because there is no member: a guest crossing is not a check-in
 * and pretending otherwise would put a stranger into occupancy and into somebody's attendance. What
 * it does record is WHO opened it, which is the whole accountability of the feature.
 */
export async function openTurnstileManually(
  deps: CheckinDeps,
  ctx: TenantContext,
  deviceId: DeviceId,
  reason: string,
  /** Kimin için açıldı, biliniyorsa — ör. ayrılan yerdeki misafir (OR-76). Yalnızca kimlikler (I-13). */
  related: Readonly<Record<string, string>> = {},
): Promise<Result<{ deviceId: DeviceId }, DomainError>> {
  const device = await deps.repo.getDevice(ctx, deviceId)
  if (!device || !device.active) return err({ code: 'qr_invalid' })

  const dctx = decideContext(deps, ctx, { now: deps.clock.now(), commandId: null })
  const decided = decideOpenTurnstileManually(dctx, deviceId, device.branchId, reason, related)
  if (!decided.ok) return decided

  // State and its event in ONE write (#1). The state here is the DEVICE — the branch's occupancy is
  // untouched, because nobody was identified and nobody entered.
  await deps.repo.saveDeviceWithEvents(ctx, { ...device, lastSeenAt: deps.clock.now() }, decided.value)
  return ok({ deviceId })
}

/**
 * Geçerli bir paketin kapı için özeti (OR-78). Kalan ders `available` ile, kalan giriş `entriesUsed` ile —
 * entitlements modülünün kendi hesabıyla; burada yeniden hesaplanmıyor.
 */
function girisHakki(e: Entitlement): EntryRight {
  const izin = e.productSnapshot.entryAllowance ?? null
  return {
    classOnly: e.productSnapshot.category !== 'fitness',
    credits: e.credits ? { remaining: available(e.credits), held: e.credits.held } : null,
    entries: izin === null ? null : { remaining: izin - (e.entryLedger ? entriesUsed(e.entryLedger) : 0) },
  }
}
