'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDownIcon, Loader2Icon, PlusIcon, PrinterIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Timeline } from '@/components/activity/timeline'
import { packageTimelineAction } from '@/server/actions/activity'
import {
  freezeSubscriptionAction,
  scheduleFreezeAction,
  backdateFreezeAction,
  cancelFreezeScheduleAction,
  unfreezeSubscriptionAction,
} from '@/server/actions/subscription'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { NumberInput, NumericTextInput } from '@/components/ui/number-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { domainErrorMessage } from '@/lib/domain-error'
import { saveErrorMessage } from '@/lib/stale-deployment'
import type { ProductView } from '@/server/catalog-query'
import { PaytrCheckoutDialog, type PaytrCheckout } from '@/components/paytr-checkout'
import { groupBundleParts } from '@/lib/bundle-groups'
import { createPackagePaymentAction } from '@/server/actions/payments'
import { collectAction, listDrawersAction } from '@/server/actions/finance'
import {
  adjustSubscriptionCreditsAction,
  adjustSubscriptionEntriesAction,
  amendSubscriptionAction,
  correctDiscountAction,
  discountSaleAction,
  assignSubscriptionAction,
  cancelSubscriptionAction,
  createPackageLinkSaleAction,
  listMemberSubscriptionsAction,
  reactivateSubscriptionAction,
  type SubscriptionView,
} from '@/server/actions/subscription'

type CorrReason = 'wrong_amount' | 'wrong_member' | 'duplicate' | 'other'

// "Fiziksel POS" = the studio's own card terminal, recorded by hand (no PAYTR). The two PAYTR options
// (Sanal POS, Linkle Ödeme) are added directly in the dropdown below.
const METHOD_LABEL: Record<string, string> = { cash: 'Nakit', credit_card: 'Fiziksel POS', bank_transfer: 'Havale / EFT' }
const STATUS_LABEL: Record<string, string> = { active: 'Aktif', frozen: 'Dondurulmuş', expired: 'Süresi doldu', cancelled: 'İptal' }

const tl = (k: number) => `${(k / 100).toLocaleString('tr-TR')} TL`
const toKurus = (s: string) => Math.round((Number(s) || 0) * 100)
const dateLabel = (ms: number) => new Date(ms).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul' })
const BUNDLE_CAT: Record<string, string> = { pilates_group: 'Pilates', fitness: 'Fitness', private: 'PT' }
// ms → 'yyyy-mm-dd' for a date input, never throwing: an open-ended subscription has a null validUntil,
// and `new Date(null/undefined).toISOString()` would crash the dialog on open.
// A stored date is STUDIO-local midnight (the action writes `<date>T00:00:00Z − 3h`), so it must be
// read back in the studio's day too. Reading it as UTC lands three hours earlier — on the previous
// DAY — and the input then shows a date one behind the truth. Saving it wrote that date back, and
// the package walked backwards a day per save: on 2026-08-13 a member's package lost three days
// across three edits, silently, while the screen said "Güncellendi".
//
// The correct pattern was already one line below, in `studioToday`. This is that line.
const STUDIO_UTC_OFFSET_MIN = 180 // the studio's offset, as the server action's `dayMs` uses it
const toDateInput = (ms: number | null | undefined): string => {
  if (ms == null) return ''
  const t = new Date(ms + STUDIO_UTC_OFFSET_MIN * 60_000)
  return Number.isNaN(t.getTime()) ? '' : t.toISOString().slice(0, 10)
}
// A LocalDate ('2026-10-19') as the studio reads it: 19.10.2026 (owner, 2026-10-21).
const gun = (d: string) => (d ? d.split('-').reverse().join('.') : '')
const studioToday = () => new Date(Date.now() + STUDIO_UTC_OFFSET_MIN * 60_000).toISOString().slice(0, 10)
const addDays = (d: string, days: number) => {
  // A `type="date"` input reports an EMPTY value for every intermediate keystroke until the whole
  // date is valid — so while reception types the start date, `d` is '' on each keypress. Without this
  // guard, `new Date('T00:00:00Z')` is Invalid and `.toISOString()` throws a RangeError, which React
  // turns into a full white-screen "client-side exception" mid-typing. Return '' instead of crashing.
  if (!d) return ''
  const t = new Date(`${d}T00:00:00Z`)
  if (Number.isNaN(t.getTime())) return ''
  t.setUTCDate(t.getUTCDate() + days)
  return t.toISOString().slice(0, 10)
}

// A HYBRID is ONE package the studio sold, but the domain stores it as one entitlement PER component
// (so the category wall holds — a pilates credit never opens fitness). The card must read as ONE thing,
// or two identical rows look like a duplicate (owner). Group a bundle's components by productId; the
// PRIMARY — the component carrying the price + the sale — is the card's money/date/receipt face.
type SubCard = { primary: SubscriptionView; components: SubscriptionView[] }
function toCards(subs: readonly SubscriptionView[]): SubCard[] {
  const cards: SubCard[] = subs.filter((s) => !s.isBundle).map((s) => ({ primary: s, components: [s] }))
  // One card per SALE, not per product: a renewal of the same hybrid is its own card, or "Düzenle"
  // moves the old package's dates too (Dilek Aksöz, 2026-12-11).
  const bundles = groupBundleParts(subs.filter((s) => s.isBundle), (s) => s.productId, (s) => s.purchasedAt)
  for (const g of bundles) {
    const primary = g.reduce((a, b) => (b.priceAgreedKurus > a.priceAgreedKurus ? b : a), g[0]!)
    cards.push({ primary, components: g })
  }
  return cards.sort((a, b) => b.primary.validFrom - a.primary.validFrom)
}

// What the CATALOGUE says this component normally carries — the number the product was defined with,
// which is not always the number this member was given.
//
// Reception routinely and correctly grants fewer (owner, 2026-07-28): a member migrating from the
// old system had already used one of her eight, so she was entered with seven. Nothing is wrong with
// that — what was wrong is that afterwards nobody could tell "7/7" (a reduced package, complete) from
// "7/7" (a full package of seven). The standard is shown only when it DIFFERS, so the common case
// stays quiet and the exception explains itself.
const standardCreditsFor = (s: SubscriptionView, products: readonly ProductView[]): number | null => {
  const p = products.find((x) => x.id === s.productId)
  if (!p) return null
  if (!p.components?.length) return p.creditCount
  // A bundle: match the component by category — that is what makes it this member's pilates half.
  return p.components.find((c) => c.category === s.category)?.creditCount ?? null
}

// What ONE component holds — a credit count, a giriş allowance, or unlimited time.
const componentLine = (s: SubscriptionView, products: readonly ProductView[] = []): string => {
  if (s.type !== 'credit') {
    return s.entryAllowance != null
      ? `${Math.max(0, s.entryAllowance - s.entriesUsed)}/${s.entryAllowance} giriş`
      : 'sınırsız'
  }
  const std = standardCreditsFor(s, products)
  const note = std != null && s.creditsGranted != null && std !== s.creditsGranted ? ` (normalde ${std})` : ''
  // `X/Y` reads as "X left out of Y" — a ceiling. After a gift or a correction she can hold MORE
  // than she was granted, and "9/8 kredi" is then a sentence nobody can parse: there is no eight to
  // have nine of. In that case the denominator is not a ceiling and is dropped; the number that
  // matters — what she can actually book with — stands on its own.
  const av = s.creditsAvailable ?? 0
  const granted = s.creditsGranted
  return granted != null && av <= granted ? `${av}/${granted} kredi${note}` : `${av} kredi${note}`
}

// `isOwner` decides ONE thing here: whether the freeze dialog offers to go past the studio's own
// allowance (owner, 2026-07-31). It is not the authorization — the Server Action refuses anyone
// else regardless — it only decides whether the control is drawn, the same split the workspace
// already uses for training and refunds.
/**
 * Survives the tab unmount, deliberately. Per member, per browser tab, cleared on reload — a cache
 * that is only ever a head start on data we are already re-fetching.
 */
const SUBS_CACHE = new Map<string, readonly SubscriptionView[]>()

export function SubscriptionsPanel({ memberId, memberPhone = null, products, surchargeByProduct = {}, isOwner = false, branchId = '' }: { memberId: string; memberPhone?: string | null; products: readonly ProductView[]; surchargeByProduct?: Record<string, number>; isOwner?: boolean; branchId?: string }) {
  // Seeded from the cache, so a return to this tab paints immediately instead of flashing a spinner.
  const [subs, setSubs] = useState<readonly SubscriptionView[] | null>(() => SUBS_CACHE.get(memberId) ?? null)
  const [adding, setAdding] = useState(false)
  // Passive (expired/cancelled) packages are hidden by default — they clutter the card and confuse
  // (owner). A toggle reveals them when someone genuinely wants the history.
  const [showPast, setShowPast] = useState(false)

  // Tab'lar Radix varsayılanıyla çalışıyor: Paketler'den çıkınca bileşen SÖKÜLÜYOR, geri gelince
  // sıfırdan kuruluyor. Sunucu 200 ms'de cevap veriyor ama her sekme dönüşünde boş ekran + spinner
  // görmek işi yavaş hissettiriyor (owner, 2026-08-24: "hâlâ yavaş").
  //
  // Çözüm bir istek daha az atmak değil — bekleme SIRASINDA eldekini göstermek. Modül seviyesindeki
  // önbellek sökülmeden sağ kalıyor, sekme anında doluyor, ve arkada yine tazeleniyor. Bayat veri
  // görünme süresi bir gidiş-dönüş kadar; boş ekran ise her seferinde tam süre.
  const load = useCallback(async () => {
    try {
      const fresh = await listMemberSubscriptionsAction({ memberId })
      SUBS_CACHE.set(memberId, fresh)
      setSubs(fresh)
    } catch {
      // Only empty the list if there was nothing to keep. Blanking a list that is on screen turns a
      // failed refresh into "she has no packages", which is a worse lie than a slightly old truth.
      setSubs((prev) => prev ?? [])
      toast.error('Abonelikler yüklenemedi.')
    }
  }, [memberId])

  useEffect(() => {
    void load()
  }, [load])

  const active = subs?.filter((s) => s.status === 'active' || s.status === 'frozen') ?? []
  const past = subs?.filter((s) => s.status === 'expired' || s.status === 'cancelled') ?? []
  const activeProducts = products.filter((p) => p.active)

  return (
    <section className="space-y-3 border-t border-border pt-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-foreground">Abonelikler</h3>
        {!adding ? (
          <Button variant="outline" size="sm" onClick={() => setAdding(true)} disabled={activeProducts.length === 0}>
            <PlusIcon />
            Yeni
          </Button>
        ) : null}
      </div>

      {adding ? (
        <AssignForm
          memberId={memberId}
          memberPhone={memberPhone}
          products={activeProducts}
          surchargeByProduct={surchargeByProduct}
          isOwner={isOwner}
          onCancel={() => setAdding(false)}
          onDone={() => {
            setAdding(false)
            void load()
          }}
        />
      ) : null}

      {subs === null ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" /> Yükleniyor…
        </p>
      ) : subs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Henüz abonelik yok.</p>
      ) : (
        <div className="space-y-2">
          {toCards(active).map((c) => (
            <SubscriptionRow key={c.primary.id} sub={c.primary} siblings={c.components} products={products} onChanged={load} isOwner={isOwner} memberId={memberId} branchId={branchId} surchargeByProduct={surchargeByProduct} />
          ))}
          {past.length > 0 ? (
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPast((v) => !v)}
                className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                {showPast ? 'Pasif paketleri gizle' : `Pasif paketleri göster (${past.length})`}
              </button>
              {showPast
                ? toCards(past).map((c) => <SubscriptionRow key={c.primary.id} sub={c.primary} siblings={c.components} products={products} onChanged={load} isOwner={isOwner} memberId={memberId} branchId={branchId} surchargeByProduct={surchargeByProduct} />)
                : null}
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}

function SubscriptionRow({ sub, siblings, products, onChanged, isOwner = false, memberId, branchId, surchargeByProduct = {} }: { sub: SubscriptionView; siblings: readonly SubscriptionView[]; products: readonly ProductView[]; onChanged: () => void; isOwner?: boolean; memberId: string; branchId: string; surchargeByProduct?: Record<string, number> }) {
  const [open, setOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [dialog, setDialog] = useState<'amend' | 'credit' | 'status' | null>(null)
  // Freezing stops a paid membership. It fired on a single click with no confirmation and no summary
  // — the owner pressed it to see what it did and it simply did it (2026-07-28). An act that moves a
  // member's dates deserves a sentence about what is about to happen.
  const [freezeOpen, setFreezeOpen] = useState(false)
  const [freezeDays, setFreezeDays] = useState('')
  const [freezeReason, setFreezeReason] = useState<'tatil' | 'saglik' | 'is' | 'diger'>('tatil')
  const [freezeNote, setFreezeNote] = useState('')
  // The initiative, switched on for THIS dialog only (owner, 2026-07-31). It resets with the dialog,
  // because "the last freeze exceeded her allowance" must never be the reason the next one does.
  const [freezeOverride, setFreezeOverride] = useState(false)
  // WHY the allowance is being exceeded (owner, 2026-08-31). Required by the DOMAIN, not by this
  // form — the form only asks for it early enough that nobody has to reconstruct it later.
  const [freezeOverrideReason, setFreezeOverrideReason] = useState('')
  // "Şimdi" or a window booked for later. Two dates instead of a day count, because that is how the
  // member says it — *"5'inden 15'ine kadar yokum"* — and reception should not have to do the
  // subtraction, nor come back on the 5th to press a button.
  const [freezeMode, setFreezeMode] = useState<'now' | 'later' | 'past'>('now')
  const [freezeFrom, setFreezeFrom] = useState('')
  const [freezeTo, setFreezeTo] = useState('')
  const [busy, setBusy] = useState(false)

  // Freeze and unfreeze are one click. The refusal — an upcoming booking, an exhausted budget — comes
  // back as a Turkish sentence, and NOTHING is fixed behind her back (owner, 2026-07-13).
  // A single act, whether it touches one entitlement or a bundle's several: run them in order, stop at
  // the first refusal (a Turkish sentence), and refresh once. NOTHING is fixed behind her back.
  const runAll = async (fns: (() => Promise<{ ok: boolean; error?: unknown }>)[], done: string) => {
    setBusy(true)
    try {
      for (const fn of fns) {
        const res = await fn()
        if (!res.ok) {
          toast.error(domainErrorMessage(res.error as never))
          return
        }
      }
      toast.success(done)
      onChanged()
    } finally {
      setBusy(false)
    }
  }

  const expand = () => setOpen((o) => !o)

  // A bundle is shown as ONE card; `sub` is its primary (money/date/receipt face), `siblings` its parts.
  const bundle = siblings.length > 1
  const balance = sub.balanceDueKurus
  // Freeze lives on whichever part actually grants it (a Pilates part has none). Its state drives the
  // freeze UI; the action still fans out to every part that qualifies.
  const freezeSub = siblings.find((s) => (s.freezeEntitledDays ?? 0) > 0) ?? sub
  // ONE derivation for "may this be submitted", so the button and the explanation can never disagree
  // about it — the whole failure was a control that knew the answer and did not share it.
  // ONE number, whichever way it was entered. Everything below — the warning, the summary, the
  // button — reads this, so the two modes can never disagree about how long she is stopping.
  // `later` = the form asks for a DATE RANGE (planned or backdated); `past` = the range began before today.
  const later = freezeMode !== 'now'
  const past = freezeMode === 'past'
  const rangeDays = later && freezeFrom && freezeTo ? Math.round((Date.parse(`${freezeTo}T00:00:00Z`) - Date.parse(`${freezeFrom}T00:00:00Z`)) / 86_400_000) : 0
  const freezeNum = later ? rangeDays : Number(freezeDays)
  const freezeMax = freezeSub.freezeDaysRemaining ?? 0
  const entered = later ? Boolean(freezeFrom && freezeTo) : freezeDays.trim() !== ''
  const freezeOver = entered && freezeNum > freezeMax
  // Only the owner is offered the initiative, and only where the product grants a freeze at all: a
  // Pilates package has no allowance to exceed, and giving it one is a catalogue change made once,
  // for everyone. The domain refuses it there too (`freeze_not_allowed`) whatever this says.
  const canOverride = isOwner && (freezeSub.freezeEntitledDays ?? 0) > 0
  // In force only when it is BOTH offered and ticked, and only while it is actually needed. So the
  // ordinary path cannot be reached through the exception, and an act stays an act.
  const overrideOn = canOverride && freezeOverride && freezeOver
  const overageDays = overrideOn ? freezeNum - freezeMax : 0
  // 365 is the Server Action's own ceiling. The screen names the same number so it can never offer
  // what the action will reject.
  const freezeCeiling = overrideOn ? 365 : freezeMax
  // A booked window must START in the future — today is a freeze, and it has its own event. The
  // domain refuses it either way (`freeze_start_not_future`); the screen says so first.
  // Geçmiş tarihli (owner, 2026-10-19): the start is BEFORE today and not before the package began.
  const packageStart = toDateInput(freezeSub.validFrom)
  const startsLater = !later || (past ? freezeFrom < studioToday() && freezeFrom >= packageStart : freezeFrom > studioToday())
  // The reason is part of "may this be submitted", so the button and the explanation cannot
  // disagree — the same rule the day count already follows here.
  const overrideReasonOk = !overrideOn || freezeOverrideReason.trim().length > 0
  const freezeValid =
    Number.isInteger(freezeNum) && freezeNum >= 1 && freezeNum <= freezeCeiling && startsLater && overrideReasonOk
  // Which parts of a bundle stop. Normally those with budget left; under the initiative, every part
  // that HAS a freeze right at all — otherwise an approved fortnight would skip the exhausted half
  // of a hybrid and stop only one of two packages the member thinks of as one membership.
  const freezeTargets = siblings.filter(
    (x) =>
      x.status === 'active' &&
      (overrideOn ? (x.freezeEntitledDays ?? 0) > 0 : (x.freezeDaysRemaining ?? 0) > 0),
  )
  // A window BOOKED for later. Shown on the card, because a plan nobody can see is a plan that
  // surprises everyone on the morning it fires — including the member, who booked a class for that
  // week and cannot be told why the studio stopped her.
  const scheduled = siblings.find((x) => x.freezeScheduledFrom)
  const groupFrozen = siblings.some((s) => s.status === 'frozen')
  // "Not cancelled" used to mean "active", so a package whose time had run out wore an Aktif badge
  // (owner, 2026-10-11). Active is something a part IS, not what is left over.
  const cardStatus = groupFrozen
    ? 'frozen'
    : siblings.some((s) => s.status === 'active')
      ? 'active'
      : siblings.every((s) => s.status === 'cancelled')
        ? 'cancelled'
        : 'expired'
  const contentSummary = bundle
    ? siblings.map((s) => `${BUNDLE_CAT[s.category] ?? s.category} ${componentLine(s, products)}`).join(' · ')
    : componentLine(sub, products)

  return (
    <div className="rounded-xl border border-border">
      <button type="button" onClick={expand} className="flex w-full items-center justify-between gap-2 p-3 text-left">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{sub.productName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {dateLabel(sub.validFrom)} – {dateLabel(sub.validUntil)}
            {cardStatus === 'active' ? ` · ${Math.max(0, Math.ceil((sub.validUntil - Date.now()) / 86_400_000))} gün` : ''}
            {' · '}
            {contentSummary}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {balance > 0 ? <Badge className="bg-warning/10 text-warning">{tl(balance)} açık</Badge> : null}
          <Badge variant={cardStatus === 'cancelled' ? 'destructive' : 'outline'}>{STATUS_LABEL[cardStatus] ?? cardStatus}</Badge>
          <ChevronDownIcon className={`size-4 text-muted-foreground transition ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {open ? (
        <div className="space-y-3 border-t border-border p-3">
          {/* A bundle's parts, each with what it holds — so ONE card still shows the pilates credit AND
              the fitness giriş, instead of two look-alike rows that read as a duplicate. */}
          {bundle ? (
            <div className="space-y-1 rounded-lg bg-muted/40 p-2 text-sm">
              {siblings.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{BUNDLE_CAT[s.category] ?? s.category}</span>
                  <span className="font-medium text-foreground">{componentLine(s, products)}</span>
                </div>
              ))}
            </div>
          ) : null}

          {scheduled ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning/5 p-2.5 text-sm">
              <span className="text-foreground">
                🗓️ <strong>Dondurma planlandı:</strong> {gun(scheduled.freezeScheduledFrom ?? '')} → {gun(scheduled.freezeScheduledTo ?? '')}. O gün
                sistem kendisi durduracak — üye o güne kadar derse gelebilir.
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={async () => {
                  const why = prompt('Planlanan dondurma iptal edilecek. Sebebi?')
                  // Mandatory, and refused rather than defaulted: an undo nobody explained is an undo
                  // nobody can defend (#9). The domain refuses an empty reason too.
                  if (!why?.trim()) return
                  await runAll(
                    siblings.filter((x) => x.freezeScheduledFrom).map((x) => () => cancelFreezeScheduleAction({ entitlementId: x.id, reason: why.trim() })),
                    'Planlanan dondurma iptal edildi.',
                  )
                }}
              >
                Planı iptal et
              </Button>
            </div>
          ) : null}

          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <Row label="Paket tutarı" value={tl(sub.priceAgreedKurus)} />
            {sub.discountKurus > 0 ? <Row label="İndirim" value={`− ${tl(sub.discountKurus)}`} /> : null}
            <Row label="Tahsil edilen" value={tl(sub.paidKurus)} />
            <Row label="Kalan bakiye" value={tl(balance)} />
            <Row label="Ödeme yöntemi" value={sub.method ? (METHOD_LABEL[sub.method] ?? sub.method) : '—'} />
            {sub.note ? <Row label="Açıklama" value={sub.note} /> : null}
            {/* v1.27 S3 — her freeze budget. Shown only where it exists: a Pilates package has none,
                and a row that says "0 gün" would read as a right she has and cannot use. */}
            {/* KESİRLİ SAYI OKUNMUYOR (owner, 2026-09-01). Burada "7 / 7 gün" yazıyordu ve owner onu
                *"7 hakkın 7'si kullanılmış"* diye okudu — üç üye için "dondurma hakları gitmiş"
                diye haber verdi, oysa üçünün de hakkı tamdı. Kesir, hangi tarafın ne olduğunu
                söylemez; okuyan kendi varsayımını koyar.
                Mobil uygulamada bir gün önce aynısı olmuştu: boş bir ders "0/8 dolu" yazıyordu ve
                DOLU diye okunuyordu. Aynı hatanın ikinci kez, başka bir ekranda çıkması, kesirlerin
                bu üründe genel olarak yanlış araç olduğunu söylüyor: sayıyı KELİMEYLE söyle. */}
            {freezeSub.freezeEntitledDays ? (
              <Row
                label="Dondurma hakkı"
                value={
                  (freezeSub.freezeDaysRemaining ?? 0) === 0
                    ? `Kalmadı (${freezeSub.freezeEntitledDays} gün kullanıldı)`
                    : freezeSub.freezeDaysRemaining === freezeSub.freezeEntitledDays
                      ? `${freezeSub.freezeEntitledDays} gün — hiç kullanılmadı`
                      : `${freezeSub.freezeDaysRemaining} gün kaldı (${freezeSub.freezeEntitledDays} günün ${(freezeSub.freezeEntitledDays ?? 0) - (freezeSub.freezeDaysRemaining ?? 0)}'i kullanıldı)`
                }
              />
            ) : null}
            {freezeSub.frozenSince ? (
              <Row label="Donduruldu" value={`${gun(freezeSub.frozenSince ?? '')} tarihinden beri`} />
            ) : null}
          </dl>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setDialog('amend')}>
              Düzenle
            </Button>
            {/* Hybrid → "Kredi/Giriş" opens ALL components (credit + giriş) in one screen. A plain credit
                package keeps "Kredi"; a fitness package with a giriş cap gets "Giriş hakkı". */}
            {bundle || sub.type === 'credit' || sub.entryAllowance != null ? (
              <Button variant="outline" size="sm" onClick={() => setDialog('credit')}>
                {bundle ? 'Kredi/Giriş' : sub.type === 'credit' ? 'Kredi' : 'Giriş hakkı'}
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={() => setDialog('status')}>
              {cardStatus === 'cancelled' ? 'Aktifleştir' : 'Pasife Al'}
            </Button>

            {/* v1.27 S3 — the slip reception hands the member. Opens in a new tab, because she is
                about to print it and reception's screen must not go with her. The receipt is the sale,
                which lives on the primary. */}
            <a
              href={`/receipt/sale/${sub.id}`}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
            >
              <PrinterIcon className="size-3.5" />
              Bilgi fişi
            </a>

            {/* FREEZE (v1.27 S3). Appears only where a part actually grants the right; freezing/unfreezing
                fans out to every part that qualifies, so the whole membership stops and resumes together. */}
        {/* ── Dondurma (owner, 2026-07-28) ───────────────────────────────────────────────────
          It fired on a single click: a paid membership stopped, with no confirmation and no way to
          know for how long. Now it asks the three things that make it a decision instead of a
          switch — how long, why, and (optionally) in whose words — and shows what will happen
          before it happens.

          THE DAYS ARE REAL. The nightly sweep resumes her on the planned day, so what this screen
          says is what the system will do. A number that only decorated a dialog would be worse than
          no number at all. */}
      <Dialog
        open={freezeOpen}
        onOpenChange={(o) => {
          setFreezeOpen(o)
          if (!o) {
            setFreezeDays('')
            setFreezeReason('tatil')
            setFreezeNote('')
            setFreezeOverride(false)
            setFreezeOverrideReason('')
            setFreezeMode('now')
            setFreezeFrom('')
            setFreezeTo('')
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Üyeliği dondur</DialogTitle>
            <DialogDescription>
              {freezeSub.productName} · kalan dondurma hakkı {freezeSub.freezeDaysRemaining} gün
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {/* ŞİMDİ ya da İLERİ TARİH (owner, 2026-08-31). The member says "5'inden 15'ine kadar
                yokum" on the 31st; until now the only way to honour that was for somebody to
                remember to come back on the 5th, which is to say it did not happen. */}
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {([
                ['now', 'Şimdi dondur'],
                ['later', 'İleri tarihe planla'],
                ['past', 'Geçmiş tarihli'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFreezeMode(key)}
                  className={`min-h-9 flex-1 rounded-md px-3 text-sm font-medium transition-colors ${
                    freezeMode === key ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {later ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-sm font-medium" htmlFor="fz-from">
                    Başlangıç
                  </label>
                  <Input
                    id="fz-from"
                    type="date"
                    min={past ? packageStart : addDays(studioToday(), 1)}
                    max={past ? addDays(studioToday(), -1) : undefined}
                    value={freezeFrom}
                    onChange={(e) => {
                      setFreezeFrom(e.target.value)
                      // Bir aralık, biten tarihi başlangıçtan önce olamaz — kullanıcıya bunu bir hata
                      // olarak göstermek yerine, imkânsız hale getiriyoruz.
                      if (freezeTo && freezeTo <= e.target.value) setFreezeTo(addDays(e.target.value, 1))
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium" htmlFor="fz-to">
                    Bitiş
                  </label>
                  <Input
                    id="fz-to"
                    type="date"
                    min={freezeFrom ? addDays(freezeFrom, 1) : addDays(studioToday(), 2)}
                    value={freezeTo}
                    onChange={(e) => setFreezeTo(e.target.value)}
                    disabled={!freezeFrom}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="fz-days">
                  Kaç gün dondurulacak?
                </label>
                <NumericTextInput
                  id="fz-days"
                  value={freezeDays}
                  onValueChange={setFreezeDays}
                  placeholder={`en fazla ${freezeSub.freezeDaysRemaining}`}
                  autoFocus
                />
              </div>
            )}

            <div>
              {later && entered ? (
                <p className="text-sm text-muted-foreground">
                  Seçilen aralık: <strong className="text-foreground">{rangeDays} gün</strong>
                </p>
              ) : null}
              {later && freezeFrom && !startsLater ? (
                <p className="text-sm text-danger">
                  {past
                    ? freezeFrom < packageStart
                      ? `Dondurma paketin başlangıcından (${gun(packageStart)}) önce başlayamaz.`
                      : 'Geçmiş tarihli dondurma bugünden önce başlamalı. Bugün durdurmak için “Şimdi dondur”u seçin.'
                    : 'Planlanan dondurma yarından itibaren başlamalı. Bugün durdurmak için “Şimdi dondur”u seçin.'}
                </p>
              ) : null}
              {past && entered && startsLater ? (
                <p className="text-sm text-muted-foreground">
                  {freezeTo <= studioToday()
                    ? 'Bitiş bugün ya da geçmişte: dondurma hemen kapanır ve süre şimdi uzar.'
                    : `Bitiş ileride: üyelik ${gun(freezeTo)} gününe kadar donuk kalır, o gün sistem açar.`}{' '}
                  Bu aralıkta girişi ya da katıldığı dersi olan üye dondurulamaz.
                </p>
              ) : null}
              {/* A DISABLED button that will not say why is indistinguishable from a broken one.
                  Reception typed 14 into a package that carries 7, the button greyed out in silence,
                  and the message that reached the owner was "dondur tuşu çalışmıyor" (2026-07-31).
                  The domain already refuses this — `freeze_days_exceed_budget`, never clamped — so
                  the screen's only job is to say so before she presses anything. */}
              {/* THE INITIATIVE (owner, 2026-07-31): *"admin yine de istediği kadar dondurabilsin,
                  bazı üyelere inisiyatif kullanabiliyoruz."* The allowance is the studio's standard,
                  not a wall — but exceeding it must be an ACT, so the refusal stays the default and
                  the tick is the only way past it. Reception sees the refusal, unchanged. */}
              {freezeOver && canOverride ? (
                <div className="mt-1.5 space-y-2 rounded-lg border border-warning/40 bg-warning/5 p-2.5 text-sm">
                  <p className="text-warning">
                    Bu pakette {freezeMax} gün dondurma hakkı kaldı — {freezeDays} gün, hakkın{' '}
                    <strong>{freezeNum - freezeMax} gün üzerinde</strong>.
                  </p>
                  <label className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={freezeOverride}
                      onChange={(e) => setFreezeOverride(e.target.checked)}
                      className="mt-1 size-4 shrink-0 accent-warning"
                    />
                    <span className="text-foreground">
                      <strong>Hakkı aşarak dondur.</strong> Üyelik {freezeDays} gün durur ve süresi{' '}
                      {freezeDays} gün uzar. Kalan dondurma hakkı 0 güne iner ve bu istisna kayda
                      geçer.
                    </span>
                  </label>
                  {/* SEBEP, hakkı aşınca (owner, 2026-08-31). Initiative has been allowed since
                      31 July and was SILENT: the log recorded how many days were over and nothing
                      recorded why. Asked here, at the moment of the exception, because a month later
                      nobody can reconstruct it from a date. The domain refuses without it, so this
                      box is not the rule — it is where the rule is met. */}
                  {overrideOn ? (
                    <div className="space-y-1.5 border-t border-warning/30 pt-2">
                      <label className="block font-medium text-foreground" htmlFor="fz-ovr">
                        Bu istisnanın sebebi <span className="text-danger">*</span>
                      </label>
                      <Textarea
                        id="fz-ovr"
                        rows={2}
                        maxLength={300}
                        value={freezeOverrideReason}
                        onChange={(e) => setFreezeOverrideReason(e.target.value)}
                        placeholder="Örn: uzun süre yurt dışında olacak, uzun yıllardır üyemiz"
                      />
                      <p className="text-warning">
                        ⚠️ Bu işlem paketin <strong>{freezeMax} günlük</strong> dondurma hakkını{' '}
                        <strong>{overageDays} gün aşıyor.</strong> Sistemde dikkat çekecek ve kayda geçecektir.
                      </p>
                      {freezeOverrideReason.trim().length === 0 ? (
                        <p className="text-danger">Sebep yazılmadan bu işlem yapılamaz.</p>
                      ) : null}
                    </div>
                  ) : null}
                  {freezeMax >= 1 && !later ? (
                    <button
                      type="button"
                      className="font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
                      onClick={() => {
                        setFreezeDays(String(freezeMax))
                        setFreezeOverride(false)
                      }}
                    >
                      Vazgeç, {freezeMax} gün yap
                    </button>
                  ) : null}
                </div>
              ) : freezeOver ? (
                <p className="mt-1.5 text-sm text-danger">
                  Bu pakette {freezeSub.freezeDaysRemaining} gün dondurma hakkı kaldı — daha fazlası
                  girilemez.{' '}
                  {freezeMax >= 1 ? (
                    <button
                      type="button"
                      className="font-medium underline underline-offset-2"
                      onClick={() => setFreezeDays(String(freezeMax))}
                    >
                      {freezeMax} gün yap
                    </button>
                  ) : null}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="fz-reason">
                Sebep
              </label>
              {/* A closed list, not free text: the event log is permanent, and this is the field
                  that gets counted later ("kaç dondurma sağlık sebepli?"). */}
              <select
                id="fz-reason"
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value as typeof freezeReason)}
                className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
              >
                <option value="tatil">Tatil</option>
                <option value="saglik">Sağlık</option>
                <option value="is">İş / okul</option>
                <option value="diger">Diğer</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="fz-note">
                Not <span className="font-normal text-muted-foreground">(isteğe bağlı)</span>
              </label>
              <Input
                id="fz-note"
                value={freezeNote}
                onChange={(e) => setFreezeNote(e.target.value)}
                placeholder="Kendi notunuz — üye kaydında kalır"
              />
            </div>
          </div>

          {/* The summary. Everything here is computed from what she just typed, so there is no
              gap between what the screen promises and what the system does. */}
          {freezeValid ? (
            <div className="space-y-1 rounded-xl border border-border bg-muted/30 p-3 text-sm">
              <Row
                label={later && !past ? 'Planlanan aralık' : 'Durma aralığı'}
                value={later ? `${gun(freezeFrom)} → ${gun(freezeTo)}` : `${gun(studioToday())} → ${gun(addDays(studioToday(), freezeNum))}`}
              />
              <Row
                label="Bitiş tarihi"
                value={`${dateLabel(freezeSub.validUntil)} → ${gun(addDays(toDateInput(freezeSub.validUntil), freezeNum))}`}
              />
              {/* Never a negative number: under the initiative the allowance goes to zero and stops
                  there, which is exactly what her card will read afterwards. */}
              <Row label="Sonra kalan hak" value={`${Math.max(0, freezeMax - freezeNum)} gün`} />
              {overageDays > 0 ? (
                <Row label="Hak dışı verilen" value={`${overageDays} gün`} />
              ) : null}
              {freezeTargets.length > 1 ? (
                <p className="pt-1 text-warning">
                  Bu demetteki {freezeTargets.length} paket birlikte dondurulacak.
                </p>
              ) : null}
            </div>
          ) : null}

          <p className="text-xs text-muted-foreground">
            Üyelik durur ve durduğu gün sayısı kadar süresi uzar. Belirtilen günde sistem otomatik
            devam ettirir; daha erken açmak isterseniz “Dondurmayı kaldır” diyebilirsiniz.
          </p>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFreezeOpen(false)} disabled={busy}>
              Vazgeç
            </Button>
            <Button
              disabled={busy || !freezeValid || freezeTargets.length === 0}
              onClick={async () => {
                // Read ONCE, here: the dialog closes immediately, and a flag re-read after the reset
                // would send the ordinary path under an approval the owner had already given.
                const days = freezeNum
                const override = overrideOn
                const ovrReason = freezeOverrideReason.trim() || null
                const mode = freezeMode
                const plan = mode !== 'now'
                const from = freezeFrom
                const to = freezeTo
                setFreezeOpen(false)
                await runAll(
                  freezeTargets.map((x) => () =>
                    mode === 'past'
                      ? backdateFreezeAction({
                          entitlementId: x.id,
                          from,
                          to,
                          reason: freezeReason,
                          note: freezeNote.trim() || null,
                          override,
                          overrideReason: ovrReason,
                        })
                      : plan
                      ? scheduleFreezeAction({
                          entitlementId: x.id,
                          from,
                          to,
                          reason: freezeReason,
                          note: freezeNote.trim() || null,
                          override,
                          overrideReason: ovrReason,
                        })
                      : freezeSubscriptionAction({
                          entitlementId: x.id,
                          plannedDays: days,
                          reason: freezeReason,
                          note: freezeNote.trim() || null,
                          override,
                          overrideReason: ovrReason,
                        }),
                  ),
                  mode === 'past'
                    ? `Geçmiş tarihli dondurma kaydedildi: ${gun(from)} → ${gun(to)}.`
                    : plan
                    ? `Dondurma planlandı: ${gun(from)} → ${gun(to)}. O gün sistem kendisi durduracak.`
                    : override
                      ? 'Üyelik hak aşılarak donduruldu.'
                      : 'Üyelik donduruldu.',
                )
              }}
            >
              {past ? (overrideOn ? 'Hakkı aşarak geçmişe dondur' : 'Geçmiş tarihle dondur') : later ? (overrideOn ? 'Hakkı aşarak planla' : 'Dondurmayı planla') : overrideOn ? 'Hakkı aşarak dondur' : 'Dondur'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

          {groupFrozen ? (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() =>
                  runAll(
                    siblings.filter((s) => s.status === 'frozen').map((s) => () => unfreezeSubscriptionAction({ entitlementId: s.id })),
                    'Üyelik yeniden başladı.',
                  )
                }
              >
                Dondurmayı kaldır
              </Button>
            ) : freezeSub.status === 'active' &&
              // Reception sees the button while there is budget to spend. The owner sees it whenever
              // the package HAS a freeze right at all — an exhausted allowance is precisely the case
              // the initiative exists for, and a hidden button is a decision she cannot make.
              ((freezeSub.freezeDaysRemaining ?? 0) > 0 || (isOwner && (freezeSub.freezeEntitledDays ?? 0) > 0)) ? (
              <Button variant="outline" size="sm" disabled={busy} onClick={() => setFreezeOpen(true)}>
                Dondur
              </Button>
            ) : null}
          </div>

          {/* What the SWEEP will actually do, in a date. It used to say "hakkı N gün kaldı,
              dolduğunda sistem devam ettirir" — which stopped being true the day freezes got a
              planned end (a three-day freeze on a seven-day budget resumes on day three), and became
              actively misleading under an initiative, where the budget reads 7 and she returns on
              day 14. The date is read from the freeze, so the sentence cannot drift from the act. */}
          {groupFrozen ? (
            <p className="rounded-md bg-info/5 p-2 text-sm text-info">
              Üyelik durdu. Kaldırdığında, durduğu gün sayısı kadar süresi uzayacak.{' '}
              {freezeSub.freezeEndsOn ? (
                <>
                  Sistem <strong>{gun(freezeSub.freezeEndsOn ?? '')}</strong> tarihinde otomatik devam ettirir.
                </>
              ) : (
                <>
                  Dondurma hakkı <strong>{freezeSub.freezeDaysRemaining} gün</strong> kaldı,
                  dolduğunda sistem otomatik devam ettirir.
                </>
              )}
            </p>
          ) : null}

          {/* The PACKAGE TIMELINE (v1.22): purchased → credit held → consumed → extended →
              frozen → expired. Shown for the primary — the part that carries the sale. */}
          <div>
            {/* Collapsed by default — the timeline is dense and rarely needed during day-to-day use. */}
            <button
              type="button"
              onClick={() => setHistoryOpen((h) => !h)}
              className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Paket geçmişi
              <ChevronDownIcon className={`size-3.5 transition ${historyOpen ? 'rotate-180' : ''}`} />
            </button>
            {historyOpen ? (
              <div className="mt-1.5">
                <Timeline
                  key={sub.id}
                  lifecycle
                  load={() => packageTimelineAction({ entitlementId: sub.id })}
                  emptyLabel="Bu paket için henüz hareket yok."
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {dialog === 'amend' ? <AmendDialog sub={sub} siblings={siblings} memberId={memberId} branchId={branchId} isOwner={isOwner} surchargeByProduct={surchargeByProduct} onClose={() => setDialog(null)} onDone={() => { setDialog(null); onChanged() }} /> : null}
      {dialog === 'credit' ? <ContentDialog items={siblings} onClose={() => setDialog(null)} onDone={() => { setDialog(null); onChanged() }} /> : null}
      {dialog === 'status' ? <StatusDialog sub={sub} siblings={siblings} onClose={() => setDialog(null)} onDone={() => { setDialog(null); onChanged() }} /> : null}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right text-foreground">{value}</dd>
    </>
  )
}

// ── Assign a new subscription (the 10-step flow, inline) ──
function AssignForm({
  memberId,
  memberPhone = null,
  products,
  surchargeByProduct = {},
  isOwner = false,
  onCancel,
  onDone,
}: {
  memberId: string
  memberPhone?: string | null
  products: readonly ProductView[]
  surchargeByProduct?: Record<string, number>
  isOwner?: boolean
  onCancel: () => void
  onDone: () => void
}) {
  // No product pre-selected (owner): the dropdown starts on "Paket seç" so reception picks deliberately
  // instead of accidentally saving whatever happened to be first.
  const [productId, setProductId] = useState('')
  const product = products.find((p) => p.id === productId)
  // The non-cash surcharge for the SELECTED package (category rule, computed server-side). A default the
  // admin can override below — for a non-cash method it is added to what the member owes.
  const surchargeKurus = product ? surchargeByProduct[product.id] ?? 0 : 0
  // Hibrit demet: the admin edits each component's credit / entry count at the desk, pre-filled from the
  // catalogue. Index-aligned to product.components; sent as componentOverrides.
  const isBundle = (product?.components?.length ?? 0) > 0
  const [componentCounts, setComponentCounts] = useState<number[]>([])
  const [validFrom, setValidFrom] = useState(studioToday())
  const [validUntil, setValidUntil] = useState('')
  // Credit is a freely-editable STRING (owner): reception can clear it and type any number; it defaults
  // to the package's credit and is clamped to [0, packageCredit] only on save. `creditTouched` lets the
  // field go EMPTY while editing — before, clearing it snapped back to the package default ("sildirmiyor").
  const [creditInput, setCreditInput] = useState('')
  const [creditTouched, setCreditTouched] = useState(false)
  // Price is fixed to the package (read-only field), so this never changes — kept only so `effectivePrice`
  // and the collected default read from one place.
  const [priceTl] = useState('')
  const [collectedTl, setCollectedTl] = useState('')
  // AN EMPTY FIELD IS AN ANSWER, NOT AN ABSENCE (owner, 2026-08-03).
  //
  // The amount used to fall back to the full price whenever its text was '' — so clearing it to type a
  // fresh number instantly refilled it with the package price, and reception had to edit around the
  // digits already there. On a 6.000 package she cleared it, and it fought her back to 6.000.
  //
  // `touched` separates "nobody has typed here yet" (show the default: most sales are paid in full)
  // from "she deliberately emptied it" (respect it: that is a sale with nothing collected, which is
  // legal and is exactly how a debt is recorded). The credit field next to it has had this since it
  // was built; the money field did not, which is the one that matters.
  const [collectedTouched, setCollectedTouched] = useState(false)
  // İNDİRİM (owner, 2026-08-06). Only the owner sees this field at all — reception sells at the list
  // price, and the server refuses a discount from anyone else rather than quietly dropping it.
  const [discountTl, setDiscountTl] = useState('')
  const [discountReason, setDiscountReason] = useState('gift')
  const [discountNote, setDiscountNote] = useState('')
  const [method, setMethod] = useState('cash')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Sanal POS / Linkle Ödeme open the shared PAYTR checkout surface with this result.
  const [checkout, setCheckout] = useState<PaytrCheckout | null>(null)
  // A submit error is only meaningful for the inputs that produced it. The instant ANY field changes
  // (package, method, dates, amount, credit, bundle counts), the old "Geçerli bir tutar girin." is stale
  // — clear it in ONE place so no field can be forgotten (switching packages used to leave it lingering).
  useEffect(() => setError(null), [productId, method, validFrom, validUntil, collectedTl, creditInput, componentCounts, discountTl, discountReason])
  // A different PACKAGE means a different sale, so the default becomes the right answer again — a
  // number typed for the previous package is not.
  //
  // `method` was in this list until 2026-08-24 and it silently threw away money. Reception types
  // "10", then picks Linkle Ödeme, and the field snaps back to the full package price with the
  // dropdown covering it — the link goes out for ₺2.500 instead of ₺10 and nothing said so. The
  // default still follows the method for anyone who has NOT typed: `effectiveCollected` recomputes
  // from `owedKurus`, which already moves with the card surcharge. What is gone is only the part
  // that discarded a figure a human had entered.
  useEffect(() => setCollectedTouched(false), [productId])
  const paidRef = useRef(false) // set when a Sanal POS payment confirms — decides whether closing keeps the form

  const isPaytr = method === 'sanal_pos' || method === 'link'

  // Which provider THIS link goes through. '' = the studio's own setting, which is the answer almost
  // every time. Reception overrides it for the one case the default cannot serve — today, a member
  // who wants more instalments than the studio's provider offers (owner, 2026-08-24).
  const [linkProvider, setLinkProvider] = useState<'' | 'paytr' | 'tami'>('')
  useEffect(() => setLinkProvider(''), [method, productId])

  // Defaults follow the chosen product + start date.
  const autoUntil = useMemo(() => (product ? addDays(validFrom, product.durationDays) : ''), [product, validFrom])
  const effectiveUntil = validUntil || autoUntil
  // The form's base is the CASH price. `priceInKurus` is the card figure on a product that carries its
  // own cash price (the campaign case), and pre-filling that would quietly overcharge every cash sale —
  // the surcharge below is then added back for a non-cash method, landing on the same total either way.
  const basePriceKurus = product ? product.cashPriceInKurus ?? product.priceInKurus : 0
  const effectivePrice = priceTl !== '' ? priceTl : product ? (basePriceKurus / 100).toString() : ''
  // The amount field defaults to the FULL amount owed — a normal sale is fully paid, so no phantom debt,
  // for ANY method. Non-cash (incl. Sanal POS / Link) adds the studio surcharge to what is owed. This is
  // the ONE editable amount the admin always controls (kontrol her zaman admin'de): for manual methods it
  // is what was COLLECTED (a lower value = real debt); for PAYTR it is what is CHARGED (and, for Link, the
  // debt the link collects).
  // The discount comes off what is OWED. The package still costs what it costs — the line keeps the
  // list price and the discount stays its own number in the sale, so "we sold it for less" and "we
  // sold a cheaper package" never become the same record.
  const discountKurus = isOwner ? Math.max(0, Math.min(toKurus(discountTl) || 0, toKurus(effectivePrice) || 0)) : 0
  const owedKurus = (toKurus(effectivePrice) || 0) - discountKurus + (method !== 'cash' ? surchargeKurus : 0)
  const effectiveCollected = collectedTouched ? collectedTl : owedKurus ? (owedKurus / 100).toString() : ''
  const effectiveCredit = creditInput !== '' ? creditInput : product?.creditCount != null ? String(product.creditCount) : ''
  const amountKurus = toKurus(effectiveCollected)
  // What she will still owe after this sale. Negative ⇒ more was collected than the package costs.
  const debtAfterKurus = owedKurus - amountKurus
  const creditOverride =
    product?.type === 'credit'
      ? Math.min(product.creditCount ?? Infinity, Math.max(0, Math.trunc(Number(effectiveCredit) || 0)))
      : null

  function paytrError(res: { error: { code?: string } | unknown; providerError?: string } | { error: unknown }): string {
    const detail = 'providerError' in res && res.providerError ? ` — PAYTR: ${res.providerError}` : ''
    return domainErrorMessage((res as { error: Parameters<typeof domainErrorMessage>[0] }).error) + detail
  }

  async function submit() {
    if (!product) return
    setBusy(true)
    setError(null)
    try {
      if (method === 'sanal_pos') {
        const res = await createPackagePaymentAction({
          memberId,
          productId,
          flow: 'pos',
          priceAgreedKurus: amountKurus, // admin's charge, used verbatim (no re-surcharge)
          validFrom,
          validUntil: effectiveUntil || null,
          creditOverride,
          componentOverrides: isBundle ? componentCounts : null,
          note: '',
        })
        if (res.ok) setCheckout({ flow: 'pos', redirectUrl: res.value.redirectUrl, intentId: res.value.intentId })
        else setError(paytrError(res))
      } else if (method === 'link') {
        const res = await createPackageLinkSaleAction({
          memberId,
          productId,
          validFrom,
          validUntil: effectiveUntil || null,
          creditOverride,
          componentOverrides: isBundle ? componentCounts : null,
          note: '',
          amountKurus,
          ...(linkProvider ? { provider: linkProvider } : {}),
        })
        // Grant already happened (member is now borçlu); show the link to share.
        if (res.ok) setCheckout({ flow: 'link', redirectUrl: res.value.redirectUrl, intentId: res.value.intentId })
        else setError(paytrError(res))
      } else {
        const res = await assignSubscriptionAction({
          memberId,
          productId,
          validFrom,
          validUntil: effectiveUntil || null,
          // SATIŞ, TAHSİL EDİLENLE AYNI FİYATTAN KURULUR (2026-09-04).
          //
          // Burada `effectivePrice` NAKİT fiyatıdır; kart farkı yalnızca `owedKurus`a ve dolayısıyla
          // tahsilata ekleniyordu. Sonuç: satış 12.750 yazılırken 14.000 tahsil ediliyor, aradaki
          // 1.250 hiçbir satışa tahsis edilemeden ödemenin üstünde "üye alacağı" olarak kalıyordu
          // (I-33). Ekran bunu göremiyordu bile — "Kalan bakiye 0" diyordu, çünkü satış kendi
          // içinde kapanmıştı.
          //
          // İki yönlü sessiz bir hata: stüdyonun CİROSU kart farkı kadar EKSİK, üyenin alacağı o
          // kadar FAZLA görünüyordu. Ölçüldü: 21 Ağustos–4 Eylül arası 5 satış, 4.350 TL.
          //
          // İndirim tabana uygulanmaya devam ediyor: indirim pakete verilir, kart farkına değil.
          priceAgreedKurus: toKurus(effectivePrice) + (method !== 'cash' ? surchargeKurus : 0),
          discountKurus,
          discountReason,
          discountNote,
          creditOverride,
          componentOverrides: isBundle ? componentCounts : null,
          collectedKurus: amountKurus,
          method,
          note: '',
        })
        if (res.ok) {
          toast.success('Abonelik oluşturuldu.')
          onDone()
        } else {
          setError(domainErrorMessage(res.error))
        }
      }
    } catch (e) {
      setError(saveErrorMessage(e))
    }
    setBusy(false)
  }

  return (
    <div className="space-y-3 rounded-xl border border-border p-3">
      <Labeled label="Paket">
        <Select
          value={productId}
          onValueChange={(v) => {
            setProductId(v ?? '')
            // A new package resets the credit to that package's default (and re-enables the default view).
            setCreditInput('')
            setCreditTouched(false)
            // Seed the bundle component counts from the newly-picked package's catalogue defaults.
            const np = products.find((x) => x.id === v)
            setComponentCounts(np?.components?.map((c) => c.creditCount ?? c.entryAllowance ?? 0) ?? [])
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Paket seç" />
          </SelectTrigger>
          {/* Wider popup + no truncation: package names (esp. hybrids) are long and were getting cut. */}
          <SelectContent className="max-h-[60vh] min-w-[min(28rem,88vw)]">
            {products.map((p) => (
              <SelectItem key={p.id} value={p.id} className="whitespace-nowrap py-2.5">
                {p.name} · {tl(p.cashPriceInKurus ?? p.priceInKurus)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Labeled>

      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Başlangıç">
          <Input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
        </Labeled>
        <Labeled label="Bitiş">
          <Input type="date" value={effectiveUntil} onChange={(e) => setValidUntil(e.target.value)} />
          {!product ? <p className="mt-1 text-xs text-muted-foreground">Paket seçince otomatik hesaplanır.</p> : null}
        </Labeled>
        {isBundle ? (
          <div className="col-span-2 space-y-1.5">
            <p className="text-sm font-medium text-foreground">İçerik (düzenlenebilir)</p>
            {product!.components!.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-28 text-sm text-muted-foreground">{BUNDLE_CAT[c.category] ?? c.category}</span>
                <NumberInput
                  min={0}
                  className="w-24"
                  value={componentCounts[i] ?? 0}
                  onValueChange={(n) => setComponentCounts((cs) => cs.map((x, idx) => (idx === i ? n : x)))}
                />
                <span className="text-sm text-muted-foreground">{c.creditCount != null ? 'kredi' : 'giriş'}</span>
              </div>
            ))}
          </div>
        ) : product?.type === 'credit' ? (
          <Labeled label="Kredi">
            {/* Freely editable (owner): a raw string so reception can clear and retype any number.
                Before touch, shows the package default; after touch, shows exactly what's typed (may be
                empty). Empty still SAVES as the package default (never an accidental 0). */}
            <NumericTextInput
              value={creditTouched ? creditInput : effectiveCredit}
              onValueChange={(v) => {
                setCreditInput(v)
                setCreditTouched(true)
              }}
            />
          </Labeled>
        ) : null}
        <Labeled label="Paket tutarı (TL)">
          {/* Fixed to the package price (owner): reception records how much was COLLECTED, never edits
              what the package costs. A different agreed price is a discount decision, not a data-entry one. */}
          <Input value={effectivePrice} disabled readOnly />
        </Labeled>
        {/* İNDİRİM — owner only (owner, 2026-08-06: "indirimi sadece owner ve Işıl verebilsin").
            Recorded as a DISCOUNT on the sale, not as a lower price and not as a debt: collecting
            4.200 on a 5.000 package now settles it, and the 800 stays visible as revenue the studio
            chose not to take. Before this the only way to express it was a balance that never closed
            and followed the member around the panel. */}
        {isOwner ? (
          <Labeled label="İndirim (TL)">
            <NumericTextInput
              money
              value={discountTl}
              onValueChange={setDiscountTl}
              placeholder="0"
            />
            {discountKurus > 0 ? (
              <div className="mt-2 space-y-2">
                <div className="flex gap-2">
                  <Select value={discountReason} onValueChange={(v) => setDiscountReason(v ?? 'gift')}>
                    <SelectTrigger className="h-9 flex-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gift">Jest / anlaşma</SelectItem>
                      <SelectItem value="campaign">Kampanya</SelectItem>
                      <SelectItem value="referral">Tavsiye</SelectItem>
                      <SelectItem value="coupon">Kupon</SelectItem>
                      <SelectItem value="manual">Diğer (açıklama zorunlu)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {/* Optional by the owner's decision — EXCEPT for "Diğer", where the domain requires it
                    (I-36: a discount with no reason is a hole in the revenue). The other reasons are
                    each an explanation in themselves, which is why they need no note. */}
                <Input
                  value={discountNote}
                  onChange={(e) => setDiscountNote(e.target.value)}
                  placeholder={discountReason === 'manual' ? 'Açıklama (zorunlu)' : 'Açıklama (isteğe bağlı)'}
                />
                <p className="text-sm text-muted-foreground">
                  Paket <strong>{tl(toKurus(effectivePrice) || 0)}</strong> · indirim{' '}
                  <strong>{tl(discountKurus)}</strong> → tahsil edilecek{' '}
                  <strong>{tl(owedKurus)}</strong>, borç kalmaz.
                </p>
              </div>
            ) : null}
          </Labeled>
        ) : null}
        <Labeled label={isPaytr ? 'Tahsil edilecek tutar (TL)' : 'Tahsilat (TL)'}>
          <NumericTextInput
            money
            value={effectiveCollected}
            onValueChange={(v) => {
              setCollectedTl(v)
              setCollectedTouched(true)
            }}
            placeholder="0"
          />
          {/* SAY WHAT THIS WILL DO (2026-08-03). The field DEFAULTS to the whole amount, because most
              sales are paid in full — but that default is silent, so a part payment left untouched
              records money the studio never took. It happened: a 13.000 package with 8.000 in hand
              was written down as 13.000 collected, and the attempt to fix it afterwards moved the
              PRICE instead, leaving the member owing nothing on a package she had half paid for.
              One line, computed from what she just typed, and there is no gap left to misread. */}
          {!isPaytr && owedKurus > 0 ? (
            debtAfterKurus > 0 ? (
              <p className="mt-1.5 text-sm text-warning">
                <strong>{tl(debtAfterKurus)} borç kalacak.</strong> Üye derslerini normal alır; borç
                Cari Hesap’ta görünür ve sonra tahsil edilir.
              </p>
            ) : debtAfterKurus < 0 ? (
              <p className="mt-1.5 text-sm text-warning">
                Paket tutarından <strong>{tl(-debtAfterKurus)} fazla</strong> tahsilat girildi.
              </p>
            ) : (
              <p className="mt-1.5 text-sm text-muted-foreground">Tamamı tahsil edildi, bakiye kalmayacak.</p>
            )
          ) : null}
        </Labeled>
        <Labeled label="Ödeme yöntemi">
          <Select
            value={method}
            onValueChange={(v) => setMethod(v ?? 'cash')}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(METHOD_LABEL).map(([id, label]) => (
                <SelectItem key={id} value={id}>
                  {label}
                </SelectItem>
              ))}
              <SelectItem value="sanal_pos">Sanal POS</SelectItem>
              <SelectItem value="link">Linkle Ödeme</SelectItem>
            </SelectContent>
          </Select>
        </Labeled>
        {method === 'credit_card' || method === 'bank_transfer' ? (
          surchargeKurus > 0 ? (
            <p className="col-span-2 rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
              Kart/havale farkı +{tl(surchargeKurus)} · üyeye toplam{' '}
              <strong className="text-foreground">{tl((toKurus(effectivePrice) || 0) + surchargeKurus)}</strong>
            </p>
          ) : null
        ) : null}
        {method === 'link' ? (
          <Labeled label="Ödeme sağlayıcısı">
            <Select value={linkProvider || 'default'} onValueChange={(v) => setLinkProvider(v === 'default' ? '' : (v as 'paytr' | 'tami'))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Varsayılan (stüdyo ayarı)</SelectItem>
                <SelectItem value="paytr">PayTR</SelectItem>
                <SelectItem value="tami">TAMI</SelectItem>
              </SelectContent>
            </Select>
          </Labeled>
        ) : null}
        {method === 'link' && linkProvider ? (
          <p className="col-span-2 rounded-lg bg-warning/10 px-3 py-2 text-sm text-muted-foreground">
            Bu link <strong className="text-foreground">{linkProvider === 'paytr' ? 'PayTR' : 'TAMI'}</strong> üzerinden
            gidecek. Ödeme, oluşturulduğu sağlayıcıyla tamamlanır — stüdyo ayarını sonradan değiştirmeniz bu linki
            etkilemez.
          </p>
        ) : null}
        {isPaytr ? (
          <p className="col-span-2 rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
            {method === 'sanal_pos'
              ? 'Kart formu (taksit + 3D) panelde açılır; ödeme onaylanınca paket atanır.'
              : 'Paket hemen atanır (üye borçlu görünür); link ödenince borç otomatik kapanır ve kasaya işlenir.'}
            {surchargeKurus > 0 ? ' Tutar kart farkını içerir; düzenleyebilirsiniz.' : ''}
          </p>
        ) : null}
      </div>

      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}

      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={onCancel} disabled={busy}>
          Vazgeç
        </Button>
        <Button className="flex-1" onClick={submit} disabled={busy || !product}>
          {busy ? <Loader2Icon className="animate-spin" /> : null}
          {method === 'sanal_pos' ? 'Ödemeyi Başlat' : method === 'link' ? 'Link Oluştur' : 'Kaydet'}
        </Button>
      </div>

      <PaytrCheckoutDialog
        checkout={checkout}
        memberId={memberId}
        memberPhone={memberPhone}
        title={linkProvider === 'tami' ? 'TAMI ile Paket Sat' : linkProvider === 'paytr' ? 'PayTR ile Paket Sat' : 'Kartla Paket Sat'}
        onPaid={() => {
          paidRef.current = true
        }}
        onClose={() => {
          // Close the form (and reload) ONLY when something actually landed: a confirmed Sanal POS
          // payment, or a Link sale (the package was already granted). A Sanal POS closed BEFORE payment
          // must keep the form exactly as reception filled it — she may retry or switch method.
          const settled = paidRef.current || checkout?.flow === 'link'
          paidRef.current = false
          setCheckout(null)
          if (settled) onDone()
        }}
      />
    </div>
  )
}

function ReasonDialogShell({
  title,
  description,
  children,
  reason,
  setReason,
  busy,
  onClose,
  onSubmit,
  submitLabel = 'Kaydet',
  destructive = false,
}: {
  title: string
  description?: string
  children?: React.ReactNode
  reason: string
  setReason: (v: string) => void
  busy: boolean
  onClose: () => void
  onSubmit: () => void
  submitLabel?: string
  destructive?: boolean
}) {
  return (
    <Dialog open onOpenChange={(o) => (o ? null : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
        <Textarea placeholder="Sebep (opsiyonel)" value={reason} onChange={(e) => setReason(e.target.value)} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Vazgeç
          </Button>
          <Button variant={destructive ? 'destructive' : 'default'} onClick={onSubmit} disabled={busy}>
            {busy ? <Loader2Icon className="animate-spin" /> : null}
            {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Editing a package changes DATES and PRICE. It does not take money.
//
function MoneyBlock({ sub, memberId, branchId, isOwner = false, onDone, surchargeByProduct = {} }: { sub: SubscriptionView; memberId: string; branchId: string; isOwner?: boolean; onDone: () => void; surchargeByProduct?: Record<string, number> }) {
  const due = sub.balanceDueKurus
  const [open, setOpen] = useState(false)
  // İNDİRİM, satıştan sonra (owner, 2026-08-07). The other half of OR-32: the sale-time field could
  // not reach a package already sold, and reception's only lever was to edit the price down — which
  // closes the balance and loses both what the package costs and that anything was given away.
  const [discOpen, setDiscOpen] = useState(false)
  const [discTl, setDiscTl] = useState((due / 100).toString())
  const [discReason, setDiscReason] = useState('gift')
  const [discNote, setDiscNote] = useState('')
  // Correcting a discount someone entered wrongly (2026-08-11). Its own state, because it is a
  // different act from granting one and the two must never share a half-filled form.
  const [corrOpen, setCorrOpen] = useState(false)
  const [corrTl, setCorrTl] = useState('')
  const [corrReason, setCorrReason] = useState<CorrReason>('wrong_amount')
  const [corrNote, setCorrNote] = useState('')
  const [amount, setAmount] = useState((due / 100).toString())
  const [method, setMethod] = useState<'cash' | 'credit_card' | 'bank_transfer'>('cash')
  const [drawers, setDrawers] = useState<readonly { id: string; status: string; kind: string }[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    void listDrawersAction().then((d) => setDrawers(d as never)).catch(() => setDrawers([]))
  }, [open])

  async function collect() {
    const kurus = toKurus(amount)
    if (kurus <= 0) return
    setBusy(true)
    try {
      // The same drawer rule Cari Hesap uses: cash and physical POS bind to an OPEN cash drawer when
      // there is one, so the money lands in today's kasa rather than beside it.
      const openCash = drawers.find((d) => d.status === 'open' && d.kind === 'cash') ?? null
      const res = await collectAction({
        memberId,
        branchId,
        amountKurus: kurus,
        method,
        drawerId: method === 'bank_transfer' ? null : openCash?.id ?? null,
        note: null,
        // PARA, ÜSTÜNDE DURDUĞUN PAKETE YAZILIR (owner onayı, 2026-09-29).
        //
        // Burası `saleId` göndermiyordu, ve `collect` o zaman EN ESKİ borçtan mahsup ediyor. Yani
        // iki açık paketi olan bir üyede B paketinin kutusundan tahsilat alınca para A'ya gidiyordu:
        // ekran "tahsil edildi" diyor, B'nin borcu duruyor, ve kimse yanlış bir şey yapmamış
        // görünüyor. Cari Hesap'taki satır düğmesi bunu zaten doğru yapıyordu; bu kutu yapmıyordu.
        //
        // `saleId` yoksa (satışı olmayan aktarılmış paket) eski davranış sürüyor — uydurulacak bir
        // satış yok, ve en eski borçtan mahsup en azından bilinen bir kural.
        ...(sub.saleId ? { saleId: sub.saleId } : {}),
      })
      if (res.ok) {
        toast.success(
          res.value.unallocated > 0
            ? `Tahsilat alındı. ${tl(res.value.unallocated)} üyenin alacağı olarak duruyor.`
            : sub.saleId
              ? 'Tahsilat alındı, bu paketin borcuna işlendi.'
              : 'Tahsilat alındı ve borca mahsup edildi.',
        )
        onDone()
      } else {
        toast.error(domainErrorMessage(res.error))
      }
    } catch (e) {
      // A stale tab is the likeliest cause and the one the desk can act on; a generic
      // "kaydedilemedi" sends reception looking for a fault that is not there (OR-17).
      toast.error(saveErrorMessage(e))
    }
    setBusy(false)
  }

  async function applyCorrection() {
    const kurus = toKurus(corrTl)
    if (kurus <= 0 || !sub.saleId || corrNote.trim() === '') return
    setBusy(true)
    try {
      const res = await correctDiscountAction({ saleId: sub.saleId, amountKurus: kurus, reason: corrReason, note: corrNote.trim() })
      if (res.ok) {
        toast.success('İndirim düzeltildi.')
        onDone()
      } else {
        toast.error(domainErrorMessage(res.error))
      }
    } catch (e) {
      toast.error(saveErrorMessage(e))
    }
    setBusy(false)
  }

  async function applyDiscount() {
    const kurus = toKurus(discTl)
    if (kurus <= 0 || !sub.saleId) return
    setBusy(true)
    try {
      const res = await discountSaleAction({ saleId: sub.saleId, amountKurus: kurus, reason: discReason, note: discNote.trim() || undefined })
      if (res.ok) {
        toast.success('İndirim uygulandı, borç kapandı.')
        onDone()
      } else {
        toast.error(domainErrorMessage(res.error))
      }
    } catch (e) {
      toast.error(saveErrorMessage(e))
    }
    setBusy(false)
  }

  return (
    <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3 text-sm">
      <Row label="Paket tutarı" value={tl(sub.priceAgreedKurus)} />
      {/* Only when there IS one. Without this row the three numbers below do not add up — the price
          is BEFORE the discount and the rest are after — and a closed debt reads as a missing one.
          That is exactly how it was read on 2026-08-10: "5.000 agreed, 4.200 collected, no debt,
          and where did my discount button go?" The button was correctly hidden; the number that
          explains why was simply never shown. */}
      {sub.discountKurus > 0 ? (
        <div className="flex items-center justify-between gap-2">
          <Row label="İndirim" value={`− ${tl(sub.discountKurus)}`} />
          {/* Owner only, like granting one (OR-32). It exists because for five days reception could
              GIVE a discount and nobody could correct one — the studio had to ask the developer to
              fix its own books. */}
          {isOwner && sub.saleId && !corrOpen ? (
            <button type="button" className="shrink-0 text-xs font-medium text-primary hover:underline" onClick={() => setCorrOpen(true)}>
              Düzelt
            </button>
          ) : null}
        </div>
      ) : null}
      {corrOpen ? (
        <div className="space-y-2 rounded-lg border border-border bg-background p-2">
          <div className="grid grid-cols-2 gap-2">
            <Labeled label="Geri alınacak (TL)">
              <NumericTextInput money value={corrTl} onValueChange={setCorrTl} />
            </Labeled>
            <Labeled label="Sebep">
              <Select value={corrReason} onValueChange={(v) => setCorrReason((v ?? 'wrong_amount') as CorrReason)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="wrong_amount">Yanlış tutar</SelectItem>
                  <SelectItem value="wrong_member">Yanlış üye</SelectItem>
                  <SelectItem value="duplicate">Mükerrer</SelectItem>
                  <SelectItem value="other">Diğer</SelectItem>
                </SelectContent>
              </Select>
            </Labeled>
          </div>
          {/* Mandatory whatever the reason — stricter than granting one, because "why was this
              corrected" has no default answer. */}
          <Input value={corrNote} onChange={(e) => setCorrNote(e.target.value)} placeholder="Açıklama (zorunlu)" />
          <p className="text-xs text-muted-foreground">
            İndirim <strong>{tl(Math.max(0, sub.discountKurus - (toKurus(corrTl) || 0)))}</strong> olur;
            geri alınan tutar <strong>borca döner</strong>, para iadesi yapılmaz. Verilen indirim kaydı silinmez.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1" onClick={() => setCorrOpen(false)} disabled={busy}>
              Vazgeç
            </Button>
            <Button
              size="sm"
              className="flex-1"
              onClick={applyCorrection}
              disabled={busy || toKurus(corrTl) <= 0 || toKurus(corrTl) > sub.discountKurus || corrNote.trim() === ''}
            >
              {busy ? <Loader2Icon className="animate-spin" /> : null} Düzelt
            </Button>
          </div>
        </div>
      ) : null}
      <Row label="Tahsil edilen" value={tl(sub.paidKurus)} />
      <Row label="Kalan borç" value={due > 0 ? tl(due) : '—'} />
      {due > 0 ? (
        open ? (
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <Labeled label="Tahsilat (TL)">
                <NumericTextInput money value={amount} onValueChange={setAmount} />
              </Labeled>
              <Labeled label="Yöntem">
                <Select value={method} onValueChange={(v) => setMethod((v ?? 'cash') as typeof method)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(METHOD_LABEL).map(([id, label]) => (
                      <SelectItem key={id} value={id}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Labeled>
            </div>
            {/* ── NAKİT FİYATINA KURULMUŞ PAKET, KARTLA TAHSİLAT (owner, 2026-09-29) ──────────
                Burcu Akça: paket 15 Eylül'de "nakit vereceğim" denildiği için 8.500 ₺'den kuruldu,
                para 29 Eylül'de kartla ve 9.500 ₺ olarak alındı. Tahsis edilebilen 8.500; kalan
                1.000 ₺ hiçbir satışa yazılamayıp ÜYENİN ALACAĞI olarak durdu, ve bunu kimse fark
                etmedi. Elle onarıldı (`fix-burcu-akca-kart-farki-2026-09-29`).

                Kapanmış bir satışın tutarını yerinde artıran bir işlem YOK — indirim var, zam yok,
                ve bu doğru. O yüzden doğru sıra şudur: ÖNCE paketin fiyatını kart fiyatına çek,
                SONRA tahsil et. Düğme bunu yapıyor; tutarı kendiliğinden şişirmiyor, çünkü fazla
                tutar tam da bu hatanın kendisi.

                Otomatik değil, çünkü fark her zaman geçerli değil: üye pazarlık etmiş, indirim
                almış ya da fiyat zaten kart fiyatından kurulmuş olabilir. Karar masanın. */}
            {method !== 'cash' && (surchargeByProduct[sub.productId] ?? 0) > 0 ? (
              <div className="space-y-2 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2">
                <p className="text-xs text-warning">
                  Bu paketin tutarı <strong>{tl(sub.priceAgreedKurus)}</strong>. Kart/havale farkı{' '}
                  <strong>+{tl(surchargeByProduct[sub.productId] ?? 0)}</strong> — fiyat nakit
                  esasına göre kurulduysa, kart tutarını buraya yazmak farkı satışa yazmaz; fark
                  üyenin alacağı olarak kalır.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true)
                    try {
                      const yeni = sub.priceAgreedKurus + (surchargeByProduct[sub.productId] ?? 0)
                      const res = await amendSubscriptionAction({
                        entitlementId: sub.id,
                        priceAgreedKurus: yeni,
                        reason: 'Kart/havale farkı eklendi — tahsilat nakit dışı yöntemle alınıyor.',
                      })
                      if (res.ok) {
                        toast.success(`Paket tutarı ${tl(yeni)} oldu. Şimdi tahsil edebilirsin.`)
                        onDone()
                      } else {
                        toast.error(domainErrorMessage(res.error))
                      }
                    } catch (e) {
                      toast.error(saveErrorMessage(e))
                    }
                    setBusy(false)
                  }}
                >
                  Paket tutarına kart farkını ekle (+{tl(surchargeByProduct[sub.productId] ?? 0)})
                </Button>
              </div>
            ) : null}
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setOpen(false)} disabled={busy}>
                Vazgeç
              </Button>
              <Button size="sm" className="flex-1" onClick={collect} disabled={busy || toKurus(amount) <= 0}>
                {busy ? <Loader2Icon className="animate-spin" /> : null} Tahsilatı Kaydet
              </Button>
            </div>
          </div>
        ) : discOpen ? (
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <Labeled label="İndirim (TL)">
                <NumericTextInput money value={discTl} onValueChange={setDiscTl} />
              </Labeled>
              <Labeled label="Sebep">
                <Select value={discReason} onValueChange={(v) => setDiscReason(v ?? 'gift')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gift">Jest / anlaşma</SelectItem>
                    <SelectItem value="campaign">Kampanya</SelectItem>
                    <SelectItem value="referral">Tavsiye</SelectItem>
                    <SelectItem value="coupon">Kupon</SelectItem>
                    <SelectItem value="manual">Diğer (açıklama zorunlu)</SelectItem>
                  </SelectContent>
                </Select>
              </Labeled>
            </div>
            <Input
              value={discNote}
              onChange={(e) => setDiscNote(e.target.value)}
              placeholder={discReason === 'manual' ? 'Açıklama (zorunlu)' : 'Açıklama (isteğe bağlı)'}
            />
            {/* Said out loud, because this is the distinction the whole feature exists for: the
                package still costs what it costs. */}
            <p className="text-xs text-muted-foreground">
              Paket tutarı <strong>{tl(sub.priceAgreedKurus)}</strong> olarak kalır;{' '}
              <strong>{tl(toKurus(discTl) || 0)}</strong> indirim olarak kaydedilir ve borç{' '}
              <strong>{tl(Math.max(0, due - (toKurus(discTl) || 0)))}</strong> olur.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setDiscOpen(false)} disabled={busy}>
                Vazgeç
              </Button>
              <Button
                size="sm"
                className="flex-1"
                onClick={applyDiscount}
                disabled={busy || toKurus(discTl) <= 0 || toKurus(discTl) > due || (discReason === 'manual' && discNote.trim() === '')}
              >
                {busy ? <Loader2Icon className="animate-spin" /> : null} İndirimi Uygula
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1" onClick={() => setOpen(true)}>
              Tahsilat Al
            </Button>
            {/* Owner only, same rule as the sale-time discount (OR-32) — reception collects, the
                owner decides what the studio gives away. */}
            {isOwner && sub.saleId ? (
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setDiscOpen(true)}>
                İndirim Uygula
              </Button>
            ) : null}
          </div>
        )
      ) : null}
    </div>
  )
}

// It used to (Alpha Review): a "Tahsilat" box here wrote a payment onto the entitlement — the second
// money model, invisible to the till, the reports and the cari hesap. Money is taken in ONE place now,
// the Cari Hesap tab, where it lands in the ledger and in the kasa. Two ways to record a payment are
// two answers to "has she paid?", and reception would have had no way to know which one was believed.
function AmendDialog({ sub, siblings, memberId, branchId, isOwner = false, onClose, onDone, surchargeByProduct = {} }: { sub: SubscriptionView; siblings: readonly SubscriptionView[]; memberId: string; branchId: string; isOwner?: boolean; onClose: () => void; onDone: () => void; surchargeByProduct?: Record<string, number> }) {
  const [validFrom, setValidFrom] = useState(toDateInput(sub.validFrom))
  const [validUntil, setValidUntil] = useState(toDateInput(sub.validUntil))
  // The package's original length in days, taken from what it was sold as. While reception hasn't
  // hand-edited the end, changing the START shifts the END by this same length — so moving a start date
  // keeps the package's duration ("paket özelliğine göre") instead of leaving a stale end behind.
  const originalDurationDays =
    sub.validUntil && sub.validFrom ? Math.round((sub.validUntil - sub.validFrom) / 86_400_000) : null
  const [endPinned, setEndPinned] = useState(false)
  const autoUntil = originalDurationDays && originalDurationDays > 0 ? addDays(validFrom, originalDurationDays) : ''
  const effectiveUntil = endPinned ? validUntil : autoUntil || validUntil
  const [priceTl, setPriceTl] = useState((sub.priceAgreedKurus / 100).toString())
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true)
    try {
      // Dates apply to EVERY part so a bundle stays in sync; the price sits on the primary alone (the
      // other parts are priced 0 — the bundle's whole price is on the one that carries the sale).
      for (const s of siblings) {
        const res = await amendSubscriptionAction({
          entitlementId: s.id,
          reason: reason.trim(),
          validFrom,
          validUntil: effectiveUntil,
          ...(s.id === sub.id ? { priceAgreedKurus: toKurus(priceTl) } : {}),
        })
        if (!res.ok) {
          toast.error(domainErrorMessage(res.error))
          setBusy(false)
          return
        }
      }
      toast.success('Güncellendi.')
      onDone()
    } catch (e) {
      toast.error(saveErrorMessage(e))
      setBusy(false)
    }
  }

  return (
    <ReasonDialogShell title="Aboneliği düzenle" reason={reason} setReason={setReason} busy={busy} onClose={onClose} onSubmit={submit}>
      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Başlangıç">
          <Input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
        </Labeled>
        <Labeled label="Bitiş">
          <Input
            type="date"
            value={effectiveUntil}
            onChange={(e) => {
              setValidUntil(e.target.value)
              setEndPinned(true)
            }}
          />
        </Labeled>
        <Labeled label="Paket tutarı (TL)">
          <NumericTextInput money value={priceTl} onValueChange={setPriceTl} />
        </Labeled>
      </div>
      {!endPinned && originalDurationDays && originalDurationDays > 0 ? (
        <p className="text-xs text-muted-foreground">
          Bitiş, başlangıca göre paketin süresi ({originalDurationDays} gün) kadar otomatik hesaplanır. Elle
          değiştirebilirsiniz.
        </p>
      ) : null}
      {/* THE SENTENCE THAT WOULD HAVE PREVENTED IT (2026-08-03). A 13.000 package was sold with the
          collection field left at its full default, so 13.000 was recorded as taken when 8.000 was.
          The correction reached for was this field — and lowering the PRICE to 8.000 did not give
          back the 5.000: it cancelled the debt instead, leaving her owing nothing on a package she
          had half paid for. The field's own help text said where collections happen; it never said
          what changing the price DOES. */}
      <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">
        Bu alan üyenin <strong>borcunu</strong> değiştirir — tahsil edilmiş parayı değiştirmez.
        Buradaki tutarı düşürmek, alınmayan parayı alınmış saymaz; borcu siler. Yanlış tutar tahsil
        edildiyse <strong>Cari Hesap</strong> sekmesinden o ödemeyi <strong>iptal edin</strong> ve
        doğrusunu girin.
      </p>

      {/* ── PARANIN DURUMU + PARÇALI TAHSİLAT (owner, 2026-08-03) ────────────────────────────
          "Düzenle'de sadece paket fiyatı var, halbuki tahsilat tutarı olmalı — sonuçta biz parçalı
          tahsilat da yapabiliriz." Reception's instinct is to fix money where she can see it, and
          the only money field here was the one that must NOT be used for it. Now the three numbers
          that matter are stated, and the collection she actually wanted is one press away.

          It is a SEPARATE act with its own button, never folded into Kaydet: an amendment changes
          what is owed and a collection records money that arrived. One button doing both is how they
          get confused again. Same action, same drawer rules and same allocation as Cari Hesap — this
          is a second door to one room, not a second room. */}
      <MoneyBlock sub={sub} memberId={memberId} branchId={branchId} isOwner={isOwner} onDone={onDone} surchargeByProduct={surchargeByProduct} />
    </ReasonDialogShell>
  )
}

// Editing a package's grant — ABSOLUTE (owner): the field shows the CURRENT amount and reception types
// the NEW total ("17 → 4"), never a delta. Handles ONE or MANY components in a single screen: a HYBRID
// (demet) grants a credit part AND a giriş part, and the desk edits both here. A credit component moves
// through the credit ledger (adjust); a fitness giriş moves the granted allowance (amend the snapshot).
// Each value is a raw STRING so the box can be cleared and retyped (a number-bound value locked "04").
function ContentDialog({ items, onClose, onDone }: { items: readonly SubscriptionView[]; onClose: () => void; onDone: () => void }) {
  // Only components with something to edit: a credit count, or a fitness giriş cap. A pure-unlimited
  // period part (no cap) has no number to change and is left out.
  const editable = items.filter((s) => s.type === 'credit' || s.entryAllowance != null)
  // HER İKİ KUTU DA "KALAN"I SORAR (owner, 2026-08-26).
  //
  // Kredi kutusu kalan krediyi, giriş kutusu TOPLAM hakkı soruyordu — aynı dialogda iki farklı
  // anlam. Kartta ikisi de `kalan/toplam` yazdığı için owner 8 yazdı ve kart 6 gösterdi (8 toplam
  // − 2 kullanılmış). Sistem doğru hesaplıyordu; sorduğu soru ekrandaki sayı değildi.
  //
  // Kalan doğru soru, çünkü resepsiyonun elindeki bilgi o: "bu üyenin 8 girişi kalsın." Kaç tane
  // kullandığını hatırlayıp toplamı zihinden hesaplamak resepsiyonun işi değil.
  const currentOf = (s: SubscriptionView) =>
    s.type === 'credit' ? (s.creditsAvailable ?? 0) : Math.max(0, (s.entryAllowance ?? 0) - s.entriesUsed)
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(editable.map((s) => [s.id, String(currentOf(s))])),
  )
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const multi = editable.length > 1
  const unitOf = (s: SubscriptionView) => (s.type === 'credit' ? 'kredi' : 'giriş')

  async function submit() {
    // A credit component adjusts by the signed delta; a giriş re-grants the absolute allowance. Skip the
    // ones that did not change; refuse a no-op so a blank save is not mistaken for success.
    const ops: Promise<{ ok: boolean; error?: unknown }>[] = []
    for (const s of editable) {
      const target = Math.max(0, Math.trunc(Number(values[s.id]) || 0))
      const current = currentOf(s)
      if (target === current) continue
      ops.push(
        s.type === 'credit'
          ? adjustSubscriptionCreditsAction({ entitlementId: s.id, delta: target - current, note: reason.trim() })
          : // GİRİŞ: paketin hakkına DEĞİL, kullanıma dokunuyoruz. Hak ürünün verdiği sayıdır
            // (8'lik paket 8'liktir); "kalan 5 olsun" demek kullanımın düzeltilmesi demek. İlk
            // düzeltmede hakkı oynatmıştık — sayı doğru çıkıyordu ama paket 7'lik görünüyordu.
            adjustSubscriptionEntriesAction({
              entitlementId: s.id,
              targetRemaining: target,
              note: reason.trim(),
            }),
      )
    }
    if (ops.length === 0) {
      toast.error('Değişiklik yok.')
      return
    }
    setBusy(true)
    try {
      const results = await Promise.all(ops)
      const bad = results.find((r) => !r.ok)
      if (bad && !bad.ok) {
        toast.error(domainErrorMessage((bad as { error: Parameters<typeof domainErrorMessage>[0] }).error))
        setBusy(false)
        return
      }
      toast.success('Güncellendi.')
      onDone()
    } catch (e) {
      toast.error(saveErrorMessage(e))
      setBusy(false)
    }
  }

  const single = editable[0]
  return (
    <ReasonDialogShell
      title={multi ? 'Kredi/Giriş düzenle' : single?.type === 'credit' ? 'Krediyi düzelt' : 'Giriş hakkını düzelt'}
      // Kutunun ne sorduğu YAZILI. Aynı sayının "kalan" mı "toplam" mı olduğu bir kez karıştı,
      // bir daha karışmasın diye ekranda duruyor.
      description={
        multi || !single
          ? 'Üyenin KALAN hakkını girin — paketin toplamını değil.'
          : `Kalan ${unitOf(single)}: ${currentOf(single)}. Yeni KALAN ${unitOf(single)} sayısını girin.`
      }
      reason={reason}
      setReason={setReason}
      busy={busy}
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="space-y-2">
        {editable.map((s) => (
          <div key={s.id} className="flex items-center gap-2">
            {multi ? <span className="w-24 shrink-0 text-sm text-muted-foreground">{BUNDLE_CAT[s.category] ?? s.category}</span> : null}
            <NumericTextInput
              value={values[s.id] ?? ''}
              onValueChange={(next) => setValues((v) => ({ ...v, [s.id]: next }))}
            />
            <span className="w-12 shrink-0 text-sm text-muted-foreground">{unitOf(s)}</span>
          </div>
        ))}
      </div>
    </ReasonDialogShell>
  )
}

function StatusDialog({ sub, siblings, onClose, onDone }: { sub: SubscriptionView; siblings: readonly SubscriptionView[]; onClose: () => void; onDone: () => void }) {
  const reactivating = sub.status === 'cancelled'
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true)
    try {
      // A bundle is one membership: pasife al/ aktifleştir fans out to every part, or half the package
      // would be live and half not. Stop at the first refusal so nothing is half-done silently.
      for (const s of siblings) {
        const res = reactivating
          ? await reactivateSubscriptionAction({ entitlementId: s.id, reason: reason.trim() })
          : await cancelSubscriptionAction({ entitlementId: s.id, reason: reason.trim() })
        if (!res.ok) {
          toast.error(domainErrorMessage(res.error))
          setBusy(false)
          return
        }
      }
      toast.success(reactivating ? 'Aktifleştirildi.' : 'Pasife alındı.')
      onDone()
    } catch {
      toast.error('İşlem tamamlanamadı.')
      setBusy(false)
    }
  }

  return (
    <ReasonDialogShell
      title={reactivating ? 'Aboneliği aktifleştir' : 'Aboneliği pasife al'}
      reason={reason}
      setReason={setReason}
      busy={busy}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={reactivating ? 'Aktifleştir' : 'Pasife Al'}
      destructive={!reactivating}
    />
  )
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {children}
    </div>
  )
}
