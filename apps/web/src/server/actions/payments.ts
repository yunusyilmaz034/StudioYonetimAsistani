'use server'

import { randomUUID } from 'node:crypto'

import {
  productPrices,
  decideCreatePaymentIntent,
  decideRefundConfirmed,
  decideRequestRefund,
  decideSessionCreated,
  FirestoreCatalogRepository,
  FirestoreEntitlementRepository,
  FirestoreMemberRepository,
  blockedByFrozen,
  nextBundleStart,
  FirestorePaymentIntentRepository,
  FirestorePaymentLinkRepository,
  FirestoreSchedulingRepository,
  instant,
  money,
  newCorrelationId,
  normalizePhone,
  systemClock,
  type MemberId,
  type PaymentIntent,
  type PaymentProviderId,
  type ProductId,
  type StudioId,
  type TenantContext,
} from '@studio/core'
import { z } from 'zod'

import { autoSaleNote } from '@/lib/sale-credit-note'
import { LEGAL_DOCS } from '@/lib/legal'

import { requireTenantContext } from '../auth'
import { adminDb } from '../firebase-admin'
import { allowRate } from '../rate-limit'
import { getPaymentProviderConfig, paymentProviderFor, paymentSecretsPresent, tamiReadiness, DEFAULT_PAYMENT_CONFIG } from '../payment-provider'
import { fulfilOnlineSale, listPendingOnlineSales } from '../online-sale'

const OPS = ['owner', 'receptionist', 'platform_admin'] as const
const OWNER = ['owner', 'platform_admin'] as const
const nonEmpty = z.string().trim().min(1)

const intentRepo = () => new FirestorePaymentIntentRepository(adminDb())
const dctx = (ctx: TenantContext) => ({
  studioId: ctx.studioId,
  actor: ctx.actor,
  now: systemClock.now(),
  correlationId: newCorrelationId(),
  source: 'system_payment' as const,
})
// ── Provider config (Ayarlar › Entegrasyonlar › Payment Providers) ───────────────────────────
export async function getPaymentProviderSettingsAction() {
  const ctx = await requireTenantContext(OPS)
  const config = await getPaymentProviderConfig(ctx)
  // Never reveal a secret — only whether it is provisioned.
  return { config, secretsPresent: paymentSecretsPresent(), tami: tamiReadiness() }
}

export async function updatePaymentProviderSettingsAction(input: unknown) {
  const p = z
    .object({
      merchantId: z.string(),
      testMode: z.boolean(),
      callbackUrl: z.string(),
      successUrl: z.string(),
      failUrl: z.string(),
      posEnabled: z.boolean(),
      linkEnabled: z.boolean(),
      active: z.boolean(),
      // Multi-provider (2026-08-17). Absent ⇒ PAYTR, so every studio saved before today keeps
      // working without a migration.
      provider: z.enum(['paytr', 'tami']).default('paytr'),
      tamiMerchantNumber: z.string().default(''),
      tamiTerminalNumber: z.string().default(''),
    })
    .parse(input)
  const ctx = await requireTenantContext(OWNER)

  // THE ONE REFUSAL THAT MATTERS. Going live on TAMI without the JWK means a member can pay and
  // never be credited: the checkout mints, she is charged, and nothing can establish that she was.
  // Refused here rather than warned about in the UI, because a warning is something a tired person
  // clicks past at 19:00 on a Friday.
  if (p.provider === 'tami' && p.active && !tamiReadiness().canConfirm) {
    return { ok: false as const, error: { code: 'payment_provider_not_configured' as const } }
  }
  // The provider is the owner's choice again (2026-08-19). It was pinned to 'paytr' while the TAMI
  // merchant account was under review — a lock, not a design — and the refusal above is what actually
  // keeps the studio safe: TAMI cannot go active until it can CONFIRM a payment.
  await adminDb().doc(`studios/${ctx.studioId}/settings/paymentProvider`).set({ ...DEFAULT_PAYMENT_CONFIG, ...p }, { merge: true })
  return { ok: true as const }
}

// "Bağlantıyı Test Et" — a truthful readiness check. It does NOT charge anything; it reports whether
// the config + secrets are all present so the provider would be REAL rather than Unconfigured.
export async function testPaymentProviderAction() {
  const ctx = await requireTenantContext(OWNER)
  const { provider, config } = await paymentProviderFor(ctx)
  const name = config.provider === 'tami' ? 'TAMI' : 'PAYTR'
  const mode = config.testMode ? 'TEST modu' : 'canlı'
  if (provider.configured) return { ok: true as const, message: `${name} bağlantısı yapılandırılmış (${mode}).` }

  const missing: string[] = []
  if (!config.active) missing.push('Aktif değil')
  if (config.provider === 'tami') {
    if (!config.tamiMerchantNumber) missing.push('Üye İşyeri No')
    if (!config.tamiTerminalNumber) missing.push('Terminal No')
    if (!tamiReadiness().hasSecret) missing.push('Güvenlik Anahtarı (Secret Manager)')
    // Named separately because it is the one whose absence still MINTS a checkout: she would pay and
    // never be credited. The settings action refuses to activate in that state.
    if (!tamiReadiness().canConfirm) missing.push('K / Kid değeri — ödeme doğrulanamaz')
  } else {
    if (!config.merchantId) missing.push('Merchant ID')
    if (!paymentSecretsPresent()) missing.push('Merchant Key/Salt (Secret Manager)')
  }
  return { ok: false as const, message: `${name}: eksik yapılandırma — ${missing.join(', ')}` }
}

// ── Start a PAYTR payment for a PACKAGE (Sanal POS or Link). The entitlement is NOT granted here —
//    only on the verified callback (spec §4/§8). Price is recomputed from the catalogue on the
//    server, never the client's number (§16). ──
export async function createPackagePaymentAction(input: unknown) {
  const p = z
    .object({
      memberId: nonEmpty,
      productId: nonEmpty,
      flow: z.enum(['pos', 'link']),
      priceAgreedKurus: z.number().int().min(1).nullable(),
      validFrom: z.string().min(1),
      validUntil: z.string().nullable(),
      creditOverride: z.number().int().min(0).nullable(),
      // Hibrit demet: per-component counts the admin edited (index-aligned to product.components).
      componentOverrides: z.array(z.number().int().min(0).nullable()).nullable().optional(),
      note: z.string().default(''),
      // The installment cap reception offered for this payment (1 = tek çekim). Clamped to the
      // studio's configured maximum server-side.
      installments: z.number().int().min(1).max(12).optional(),
      // Which provider THIS payment goes through. Omitted ⇒ the studio's current choice, which is
      // the answer almost every time. Reception overrides it for the one case the studio's default
      // cannot serve — today that is a member who wants more instalments than TAMI is opened for
      // (owner, 2026-08-24). The intent records what was used, so nothing downstream has to guess.
      provider: z.enum(['paytr', 'tami']).optional(),
    })
    .parse(input)
  const ctx = await requireTenantContext(OPS)
  return createPackageCheckout(ctx, { ...p, componentOverrides: p.componentOverrides ?? null })
}

export interface PackageCheckoutInput {
  readonly memberId: string
  readonly productId: string
  readonly flow: 'pos' | 'link'
  readonly priceAgreedKurus: number | null
  readonly validFrom: string
  readonly validUntil: string | null
  readonly creditOverride: number | null
  readonly componentOverrides?: readonly (number | null)[] | null
  readonly note: string
  readonly installments?: number | undefined
  readonly provider?: PaymentProviderId | undefined
}

// ctx-taking core: BOTH the staff sell (above) and the member self-purchase (member API) run this one
// tested money path — the only difference is who the actor is and where the ctx came from.
export async function createPackageCheckout(ctx: TenantContext, p: PackageCheckoutInput) {
  const { provider, config } = await paymentProviderFor(ctx, p.provider)
  if (!provider.configured) return { ok: false as const, error: { code: 'payment_provider_not_configured' as const } }

  const product = await new FirestoreCatalogRepository(adminDb()).getProduct(ctx, p.productId as ProductId)
  if (!product) return { ok: false as const, error: { code: 'no_bookable_entitlement' as const } }

  // KK/havale farkı + taksit — DATA from settings, never a literal. The card price = base + surcharge;
  // priceAgreed (below) becomes that total, so revenue and the member's link both reflect it. The
  // member never sees a breakdown. (TODO(surcharge): the manual cash/havale sell + wallet-membership
  // paths are separate and NOT surcharged here.)
  const studioSettings = await new FirestoreSchedulingRepository(adminDb()).getStudioSettings(ctx)
  const maxInstallments = studioSettings?.paymentSurcharge?.maxInstallments ?? 3
  // Kontrol her zaman admin'de: an explicit priceAgreedKurus is the FINAL charged amount, used verbatim
  // (the reception form pre-fills it with price + surcharge and lets the admin override). Only the
  // default (member self-purchase → null) auto-adds the studio surcharge.
  const amount = p.priceAgreedKurus != null ? money(p.priceAgreedKurus) : money(productPrices(product, studioSettings?.paymentSurcharge).cardKurus)
  const installmentCap = Math.min(Math.max(p.installments ?? maxInstallments, 1), maxInstallments)

  const providerRef = randomUUID().replace(/-/g, '') // alphanumeric merchant_oid
  const id = `pin_${providerRef.slice(0, 20)}`
  const member = await new FirestoreMemberRepository(adminDb()).findById(ctx, p.memberId as MemberId)

  // Auto-fill the audit note when the sale LOWERS the granted credits — the grant (with its credit
  // adjustment, AD-39) runs on the PayTR callback, so an empty note there would fail AFTER the money was
  // taken. Carry a clear reason in the intent context instead.
  const clampedOverride =
    p.creditOverride == null ? null : Math.min(product.creditCount ?? Infinity, Math.max(0, Math.trunc(p.creditOverride)))
  const contextNote = autoSaleNote(product.creditCount, clampedOverride, p.note)

  const intent: PaymentIntent = {
    id,
    studioId: ctx.studioId,
    memberId: p.memberId,
    saleId: `sal_${providerRef.slice(0, 20)}`,
    purpose: 'package',
    amount,
    provider: config.provider,
    flow: p.flow,
    providerRef,
    redirectUrl: null,
    idempotencyKey: providerRef,
    status: 'draft',
    context: {
      productId: product.id as string,
      priceAgreedKurus: amount.amount,
      validFrom: p.validFrom,
      validUntil: p.validUntil,
      creditOverride: p.creditOverride,
      ...(p.componentOverrides ? { componentOverrides: p.componentOverrides } : {}),
      note: contextNote,
    },
    expiresAt: null,
    failureReason: null,
    refundedAmount: money(0),
    createdBy: ctx.actor,
    createdAt: instant(systemClock.now()),
    updatedAt: instant(systemClock.now()),
  }

  const created = decideCreatePaymentIntent(dctx(ctx), intent)
  await intentRepo().saveIntent(ctx, created.next, created.events)

  const checkout = await provider.createCheckout(p.flow, {
    intentId: id,
    providerRef,
    amount,
    itemName: product.name,
    memberName: member?.fullName ?? 'Üye',
    memberEmail: (member?.email as string | null) ?? null,
    memberPhone: (member?.phone as string | null) ?? null,
    userIp: '85.34.78.112', // server-side placeholder; PAYTR requires a value, refined at the edge
    ...returnUrls(config, ctx.studioId as string, providerRef, {
      ok: config.successUrl || `${baseUrl(config)}/portal`,
      fail: config.failUrl || `${baseUrl(config)}/portal`,
    }),
    callbackUrl: callbackUrl(ctx, config),
    testMode: config.testMode,
    expiresInSeconds: 30 * 60,
    maxInstallment: installmentCap,
  })
  if (!checkout.ok || !checkout.redirectUrl) {
    // The provider WAS configured (checked above) — this is a live PAYTR rejection. Surface the real
    // reason; mislabelling it "not configured" sent an hour of debugging at the wrong problem.
    console.error('[paytr] createCheckout failed', { flow: p.flow, reason: checkout.errorCode, testMode: config.testMode })
    return { ok: false as const, error: { code: 'payment_checkout_failed' as const }, providerError: checkout.errorCode }
  }

  const session = decideSessionCreated(
    dctx(ctx),
    created.next,
    checkout.redirectUrl,
    checkout.expiresAt ? instant(checkout.expiresAt) : null,
  )
  await intentRepo().saveIntent(ctx, session.next, session.events)
  return { ok: true as const, value: { intentId: id, redirectUrl: checkout.redirectUrl, flow: p.flow } }
}

// M3 — a MEMBER buying her own package from the app. memberId comes from her verified token; she picks
// a product and pays via a PAYTR link (opened in-app). Same money path as the staff sell, with sensible
// defaults (list price, today → today+duration, no credit override, single tap of installments).
// SHE BUYS IT HERSELF — from the app or the portal. Every guard here exists because there is no
// receptionist in this path to notice anything (owner scenarios, 2026-07-27).
export async function createMemberPackageCheckout(ctx: TenantContext, memberId: MemberId, productId: string) {
  const db = adminDb()
  const [product, member, existing] = await Promise.all([
    new FirestoreCatalogRepository(db).getProduct(ctx, productId as ProductId),
    new FirestoreMemberRepository(db).findById(ctx, memberId),
    new FirestoreEntitlementRepository(db).listActiveByMember(ctx, memberId),
  ])
  if (!product) return { ok: false as const, error: { code: 'no_bookable_entitlement' as const } }
  // The studio decides what may be bought unattended. `active` means reception can sell it; this is
  // the other switch, and checking it HERE (not only in the list) is what stops a stale screen or a
  // hand-made request from buying something the owner closed.
  if (!product.memberSellable) return { ok: false as const, error: { code: 'member_not_active' as const } }
  if (!member || member.status !== 'active') return { ok: false as const, error: { code: 'member_not_active' as const } }

  // ── When does it start? (owner: "sıraya alsın") ────────────────────────────────────────────
  // Behind the package it renews, so none of the days she just paid for burn unused. Category-aware:
  // a Pilates renewal never waits behind a Fitness membership, because neither can pay for the
  // other's class.
  //
  // The one case with no honest answer is a FROZEN package: its `validUntil` has not been extended
  // yet (that lands at unfreeze), so any queue date computed now is one we already know is wrong.
  // Refused rather than guessed — reception sells it, with the real dates in front of her.
  // EVERY category this purchase grants — for a hybrid that is its components, not the single
  // "face" category it displays under. Checking only the face let a hybrid's fitness half land on
  // top of a fitness membership the member had already paid for.
  const categories =
    product.components && product.components.length > 0
      ? product.components.map((c) => c.category)
      : [product.category]

  if (categories.some((c) => blockedByFrozen(existing, c, systemClock.now()))) {
    return { ok: false as const, error: { code: 'entitlement_frozen' as const } }
  }
  // ── One payment at a time ───────────────────────────────────────────────────────────────────
  // Two taps on "Satın al" produced two intents and two card charges — there is no receptionist in
  // this path to spot the second one, and the member finds out from her statement. A checkout she
  // started in the last quarter of an hour blocks a new one; older ones are abandoned baskets, not
  // pending payments, so they must not lock her out for good.
  const PENDING_WINDOW_MS = 15 * 60_000
  const pending = (await new FirestorePaymentIntentRepository(db).listByMember(ctx, memberId as string)).filter(
    (i: PaymentIntent) => i.status === 'awaiting_payment' && systemClock.now() - i.createdAt < PENDING_WINDOW_MS,
  )
  if (pending.length > 0) return { ok: false as const, error: { code: 'payment_already_pending' as const } }

  const start = nextBundleStart(existing, categories, systemClock.now())
  if (!start.ok) return { ok: false as const, error: { code: 'bundle_start_conflict' as const } }
  const startMs = start.startsAt

  const nowTr = new Date(startMs + 3 * 3_600_000)
  const validFrom = nowTr.toISOString().slice(0, 10)
  const validUntil = product.durationDays > 0 ? new Date(nowTr.getTime() + product.durationDays * 86_400_000).toISOString().slice(0, 10) : null
  return createPackageCheckout(ctx, {
    memberId: memberId as string,
    productId,
    flow: 'link',
    priceAgreedKurus: null,
    validFrom,
    validUntil,
    creditOverride: null,
    note: 'Üye uygulaması',
  })
}

// ── Wallet top-up via virtual POS (Doc 27) — the member loads her stored-value balance. Same PAYTR
//    link flow as a package, but the intent's purpose is 'wallet_topup': it grants NO package. On a
//    verified callback the money becomes a `wallet.topup` (source 'online'), idempotent via the intent.
export async function createWalletTopupCheckout(ctx: TenantContext, memberId: MemberId, amountKurus: number, flow: 'pos' | 'link' = 'link') {
  const { provider, config } = await paymentProviderFor(ctx)
  if (!provider.configured) return { ok: false as const, error: { code: 'payment_provider_not_configured' as const } }
  if (!Number.isInteger(amountKurus) || amountKurus <= 0) return { ok: false as const, error: { code: 'invalid_amount' as const } }

  const providerRef = randomUUID().replace(/-/g, '')
  const id = `pin_${providerRef.slice(0, 20)}`
  const amount = money(amountKurus)
  const member = await new FirestoreMemberRepository(adminDb()).findById(ctx, memberId)

  const intent: PaymentIntent = {
    id,
    studioId: ctx.studioId,
    memberId: memberId as string,
    saleId: `wtop_${providerRef.slice(0, 20)}`, // reserved id; a wallet top-up creates no Sale
    purpose: 'wallet_topup',
    amount,
    provider: config.provider,
    flow,
    providerRef,
    redirectUrl: null,
    idempotencyKey: providerRef,
    status: 'draft',
    context: { note: 'Cüzdan yükleme' },
    expiresAt: null,
    failureReason: null,
    refundedAmount: money(0),
    createdBy: ctx.actor,
    createdAt: instant(systemClock.now()),
    updatedAt: instant(systemClock.now()),
  }

  const created = decideCreatePaymentIntent(dctx(ctx), intent)
  await intentRepo().saveIntent(ctx, created.next, created.events)

  const checkout = await provider.createCheckout(flow, {
    intentId: id,
    providerRef,
    amount,
    itemName: 'Cüzdan Yükleme',
    memberName: member?.fullName ?? 'Üye',
    memberEmail: (member?.email as string | null) ?? null,
    memberPhone: (member?.phone as string | null) ?? null,
    userIp: '85.34.78.112',
    ...returnUrls(config, ctx.studioId as string, providerRef, {
      ok: config.successUrl || `${baseUrl(config)}/portal`,
      fail: config.failUrl || `${baseUrl(config)}/portal`,
    }),
    callbackUrl: callbackUrl(ctx, config),
    testMode: config.testMode,
    expiresInSeconds: 30 * 60,
    maxInstallment: 1,
  })
  if (!checkout.ok || !checkout.redirectUrl) {
    console.error('[paytr] wallet topup checkout failed', { reason: checkout.errorCode, testMode: config.testMode })
    return { ok: false as const, error: { code: 'payment_checkout_failed' as const }, providerError: checkout.errorCode }
  }

  const session = decideSessionCreated(dctx(ctx), created.next, checkout.redirectUrl, checkout.expiresAt ? instant(checkout.expiresAt) : null)
  await intentRepo().saveIntent(ctx, session.next, session.events)
  return { ok: true as const, value: { intentId: id, redirectUrl: checkout.redirectUrl, flow } }
}

// Staff wrapper — reception loads a member's wallet by Sanal POS or Link (in addition to the manual
// cash/havale/manuel buttons). Same verified PAYTR path; on callback the money credits her balance.
export async function createWalletTopupPaymentAction(input: unknown) {
  const p = z.object({ memberId: nonEmpty, amountKurus: z.number().int().min(1), flow: z.enum(['pos', 'link']) }).parse(input)
  const ctx = await requireTenantContext(OPS)
  return createWalletTopupCheckout(ctx, p.memberId as MemberId, p.amountKurus, p.flow)
}

// An ATTRIBUTED collection link/POS — reception sold a package on credit (grant-now, borçlu) and this
// collects the debt from a KNOWN member. Unlike the public PF-37 collection (memberId 'unattributed',
// carries a linkId), this has the real memberId and NO linkId; the callback discriminates on that and
// settles it as HER payment (posts to the kasa/ledger + clears her debt) automatically — no manual
// reconciliation. ctx-taking core (called by the staff action below), same exposure as the wallet core.
export async function createMemberCollectionCheckout(
  ctx: TenantContext,
  // `saleId` is the sale this money settles, when the caller made the two together (reception's
  // "Linkle Ödeme" for one package). Omitted ⇒ a plain balance collection, oldest debt first.
  args: {
    memberId: MemberId
    amountKurus: number
    flow: 'pos' | 'link'
    branchId: string | null
    note: string
    itemName: string
    saleId?: string
    // Omitted ⇒ the studio's current choice. Reception overrides it for the one payment the default
    // cannot serve (owner, 2026-08-24) — today, a member who wants more instalments than TAMI offers.
    provider?: PaymentProviderId
  },
) {
  const { provider, config } = await paymentProviderFor(ctx, args.provider)
  if (!provider.configured) return { ok: false as const, error: { code: 'payment_provider_not_configured' as const } }
  if (!Number.isInteger(args.amountKurus) || args.amountKurus <= 0) return { ok: false as const, error: { code: 'invalid_amount' as const } }

  const providerRef = randomUUID().replace(/-/g, '')
  const id = `pin_${providerRef.slice(0, 20)}`
  const amount = money(args.amountKurus)
  const member = await new FirestoreMemberRepository(adminDb()).findById(ctx, args.memberId)
  const settings = await new FirestoreSchedulingRepository(adminDb()).getStudioSettings(ctx)
  const maxInstallments = settings?.paymentSurcharge?.maxInstallments ?? 3

  const intent: PaymentIntent = {
    id,
    studioId: ctx.studioId,
    memberId: args.memberId as string,
    // The REAL sale when the caller made the two together. It used to be a fabricated `sal_<random>`
    // matching nothing, which is why the callback could only guess which debt to clear (OR-37).
    saleId: args.saleId ?? `sal_${providerRef.slice(0, 20)}`,
    purpose: 'collection',
    amount,
    provider: config.provider,
    flow: args.flow,
    providerRef,
    redirectUrl: null,
    idempotencyKey: providerRef,
    status: 'draft',
    // NO linkId ⇒ attributed member payment. `saleId` here is what the callback reads to settle the
    // sale this link was created for, instead of whatever debt happens to be oldest.
    context: {
      note: args.note,
      ...(args.branchId ? { branchId: args.branchId } : {}),
      ...(args.saleId ? { saleId: args.saleId } : {}),
    },
    expiresAt: null,
    failureReason: null,
    refundedAmount: money(0),
    createdBy: ctx.actor,
    createdAt: instant(systemClock.now()),
    updatedAt: instant(systemClock.now()),
  }
  const created = decideCreatePaymentIntent(dctx(ctx), intent)
  await intentRepo().saveIntent(ctx, created.next, created.events)

  const checkout = await provider.createCheckout(args.flow, {
    intentId: id,
    providerRef,
    amount,
    itemName: args.itemName,
    memberName: member?.fullName ?? 'Üye',
    memberEmail: (member?.email as string | null) ?? null,
    memberPhone: (member?.phone as string | null) ?? null,
    userIp: '85.34.78.112',
    ...returnUrls(config, ctx.studioId as string, providerRef, {
      ok: config.successUrl || `${baseUrl(config)}/portal`,
      fail: config.failUrl || `${baseUrl(config)}/portal`,
    }),
    callbackUrl: callbackUrl(ctx, config),
    testMode: config.testMode,
    expiresInSeconds: 30 * 60,
    maxInstallment: maxInstallments,
  })
  if (!checkout.ok || !checkout.redirectUrl) {
    console.error('[paytr] member collection checkout failed', { flow: args.flow, reason: checkout.errorCode, testMode: config.testMode })
    return { ok: false as const, error: { code: 'payment_checkout_failed' as const }, providerError: checkout.errorCode }
  }

  const session = decideSessionCreated(dctx(ctx), created.next, checkout.redirectUrl, checkout.expiresAt ? instant(checkout.expiresAt) : null)
  await intentRepo().saveIntent(ctx, session.next, session.events)
  return { ok: true as const, value: { intentId: id, redirectUrl: checkout.redirectUrl, flow: args.flow } }
}

// Her own payment history (the staff read is memberId-parameterised and OPS-gated; this derives her id
// from the token). Newest first, only what a receipt would show — no provider internals.
const PURPOSE_TR: Record<string, string> = { package: 'Paket', renewal: 'Yenileme', product: 'Ürün', collection: 'Tahsilat' }
export async function memberPaymentHistory(
  ctx: TenantContext,
  memberId: MemberId,
): Promise<{ id: string; amount: number; method: string; at: number; description: string }[]> {
  const intents = await intentRepo().listByMember(ctx, memberId as string)
  return intents
    .filter((i) => i.status === 'paid')
    .map((i) => ({ id: i.id, amount: i.amount.amount, method: 'Kredi Kartı', at: Number(i.createdAt), description: PURPOSE_TR[i.purpose] ?? i.purpose }))
    .sort((a, b) => b.at - a.at)
}

// ── PF-37: PUBLIC payment-link collection. UNAUTHENTICATED — anyone with the link may pay. ─────
// A powerless system context (like the portal invite) builds Admin-SDK paths; the payer has no session.
// It loads the link's FIXED amount + installment cap, and creates a `collection` intent that carries
// the buyer's OWN details (name/phone she typed here, never from PAYTR). NO member, NO product. The
// verified callback turns the paid intent into an unattributed kasa collection, which reception
// reconciles to a member. Errors are plain strings (public flow), not DomainError.
const publicCtx = (studioId: string): TenantContext => ({
  studioId: studioId as StudioId,
  branchIds: [],
  role: 'member',
  actor: { type: 'system', id: 'sys_payment_link' as never },
})

export async function getPaymentLinkPublicAction(input: unknown) {
  const p = z.object({ studioId: nonEmpty, linkId: nonEmpty }).parse(input)
  const ctx = publicCtx(p.studioId)
  const [link, settings] = await Promise.all([
    new FirestorePaymentLinkRepository(adminDb()).get(ctx, p.linkId),
    new FirestoreSchedulingRepository(adminDb()).getStudioSettings(ctx),
  ])
  // The name a customer knows the studio by — the one shown on the link's WhatsApp preview and the page.
  const studioName = settings?.company?.displayName || settings?.company?.legalName || 'Stüdyo'
  if (!link || !link.active) return { ok: false as const, studioName }
  // No PII, no studio secrets — only what the public page must render.
  return {
    ok: true as const,
    studioName,
    value: { label: link.label, amountKurus: link.amount.amount, maxInstallments: link.maxInstallments },
  }
}

export async function createCollectionCheckoutAction(input: unknown) {
  const p = z
    .object({
      studioId: nonEmpty,
      linkId: nonEmpty,
      buyerName: z.string().trim().min(2).max(120),
      buyerPhone: z.string().trim().min(7),
    })
    .parse(input)
  const ctx = publicCtx(p.studioId)

  // This is the ONE unauthenticated write in the app — throttle it per IP so the public form can't be
  // spammed into thousands of bogus PaymentIntents (12/hour is far above any real buyer).
  if (!(await allowRate(p.studioId, 'pay_checkout', 12, 60 * 60 * 1000))) return { ok: false as const, reason: 'rate_limited' as const }

  const link = await new FirestorePaymentLinkRepository(adminDb()).get(ctx, p.linkId)
  if (!link || !link.active) return { ok: false as const, reason: 'unavailable' as const }

  const phone = normalizePhone(p.buyerPhone)
  if (!phone.ok) return { ok: false as const, reason: 'invalid_phone' as const }

  const { provider, config } = await paymentProviderFor(ctx)
  if (!provider.configured) return { ok: false as const, reason: 'not_configured' as const }

  const providerRef = randomUUID().replace(/-/g, '')
  const id = `pin_${providerRef.slice(0, 20)}`
  const intent: PaymentIntent = {
    id,
    studioId: ctx.studioId,
    memberId: 'unattributed',
    saleId: `sal_${providerRef.slice(0, 20)}`,
    purpose: 'collection',
    amount: link.amount,
    provider: config.provider,
    flow: 'link',
    providerRef,
    redirectUrl: null,
    idempotencyKey: providerRef,
    status: 'draft',
    context: { linkId: link.id, buyerName: p.buyerName.trim(), buyerPhone: phone.value.e164, installments: link.maxInstallments },
    expiresAt: null,
    failureReason: null,
    refundedAmount: money(0),
    createdBy: ctx.actor,
    createdAt: instant(systemClock.now()),
    updatedAt: instant(systemClock.now()),
  }
  const created = decideCreatePaymentIntent(dctx(ctx), intent)
  await intentRepo().saveIntent(ctx, created.next, created.events)

  const checkout = await provider.createCheckout('link', {
    intentId: id,
    providerRef,
    amount: link.amount,
    itemName: link.label,
    memberName: p.buyerName.trim(),
    memberEmail: null,
    memberPhone: phone.value.e164,
    userIp: '85.34.78.112',
    ...returnUrls(config, ctx.studioId as string, providerRef, {
      ok: `${baseUrl(config)}/pay/${link.id}`,
      fail: `${baseUrl(config)}/pay/${link.id}`,
    }),
    callbackUrl: callbackUrl(ctx, config),
    testMode: config.testMode,
    expiresInSeconds: 30 * 60,
    maxInstallment: link.maxInstallments,
  })
  if (!checkout.ok || !checkout.redirectUrl) {
    // The provider's own error code, in the log. Without it a failed checkout is indistinguishable
    // from a broken button — which is exactly how the first TAMI attempt looked from the outside.
    console.warn('[checkout] refused', { provider: config.provider, testMode: config.testMode, code: checkout.ok ? 'no_redirect_url' : checkout.errorCode })
    return { ok: false as const, reason: 'checkout_failed' as const }
  }

  const session = decideSessionCreated(dctx(ctx), created.next, checkout.redirectUrl, checkout.expiresAt ? instant(checkout.expiresAt) : null)
  await intentRepo().saveIntent(ctx, session.next, session.events)
  return { ok: true as const, redirectUrl: checkout.redirectUrl }
}

// ── ONLINE ÜYELİK SATIŞI (public sales page /uyelik) ────────────────────────────────────────
// Two UNAUTHENTICATED actions. A customer — new or existing — picks a package and pays by card; the
// member is found-or-created and the package granted on the VERIFIED callback (never here). Price is
// always server-computed (base + card surcharge); the client neither sees nor sends an amount (§16).

export async function getPublicProductsAction(input: unknown) {
  const p = z.object({ studioId: nonEmpty }).parse(input)
  const ctx = publicCtx(p.studioId)
  const [products, settings] = await Promise.all([
    new FirestoreCatalogRepository(adminDb()).listProducts(ctx),
    new FirestoreSchedulingRepository(adminDb()).getStudioSettings(ctx),
  ])
  const studioName = settings?.company?.displayName || settings?.company?.legalName || 'Stüdyo'
  // Online total = base + the studio's card surcharge (the customer pays by card). PT/private never
  // appears — `onlineSellable` is off for it. No PII, no secrets: only what the page renders.
  const items = products
    .filter((pr) => pr.active && pr.onlineSellable)
    .map((pr) => ({
      id: pr.id as string,
      name: pr.name,
      description: pr.description,
      durationDays: pr.durationDays,
      // Online = by card, so `totalKurus` is always the card figure. A product carrying its own cash
      // price sets the card figure directly (the campaign case, where the gap fits no rule); without
      // one, the category surcharge derives it as before. `cashKurus` equals it when there is one
      // price — the page compares the two and says nothing when they match.
      totalKurus: productPrices(pr, settings?.paymentSurcharge).cardKurus,
      // TEK FİYAT DIŞARIDA (owner, 2026-10-23): *"panel haricinde hiçbir yerde nakit/kk diye bir ayrım olmayacak"* —
      // kartla farklı fiyat suç. Müşteriye giden her yüzey (site, sözleşme sayfaları, üye uygulaması) yalnız KART
      // fiyatını görür; nakit fiyat panelin işi. Alan, sahadaki eski uygulama sürümleri için duruyor ve kart fiyatına
      // EŞİT — onların "stüdyoda nakit …" satırı eşitlikte hiç çizilmez.
      cashKurus: productPrices(pr, settings?.paymentSurcharge).cardKurus,
    }))
    .sort((a, b) => a.totalKurus - b.totalKurus)
  // The number the buyer is told to call when she has a question. From settings, never a literal:
  // this page is the product's, not one studio's (AD-41's discipline, applied to a phone number).
  const contactPhone = settings?.company?.phone?.trim() || null
  return { ok: true as const, studioName, contactPhone, items }
}

export async function createPublicMembershipCheckoutAction(input: unknown) {
  const p = z
    .object({
      studioId: nonEmpty,
      productId: nonEmpty,
      buyerName: z.string().trim().min(2).max(120),
      buyerPhone: z.string().trim().min(7),
      buyerEmail: z.string().trim().email().or(z.literal('')).optional(),
      kvkkConsent: z.boolean(),
      // Mesafeli Satış Sözleşmesi + Ön Bilgilendirme Formu. Mandatory, and refused server-side rather
      // than only disabled in the UI — a checkout can be driven by anything that can POST.
      salesContractConsent: z.boolean().default(false),
      // The member asked to start using the package before the 14-day withdrawal period ends. On THIS
      // page the package always starts on payment day, so it is required here; a future-dated start
      // would not need it (Mesafeli Sözleşmeler Yönetmeliği m.15).
      earlyStartConsent: z.boolean().default(false),
      // İsteğe bağlı. Never a condition of purchase — a marketing consent that gates a sale is not
      // freely given and therefore is not a consent at all.
      marketingConsent: z.boolean().default(false),
      // FAZ AG-1 — where the buyer came from. Optional, short, and stored as given: it is a marketing
      // signal ("did assistants bring anyone?"), never a decision input.
      acquisition: z
        .object({
          source: z.string().trim().max(60).regex(/^[\w.-]+$/).nullable().optional(),
          referrer: z.string().trim().max(120).regex(/^[\w.-]+$/).nullable().optional(),
        })
        .optional()
        .catch(undefined),
    })
    .parse(input)
  const ctx = publicCtx(p.studioId)

  // KVKK onayı zorunlu — üye oluşturuyoruz, açık rıza olmadan ilerlemez.
  if (!p.kvkkConsent) return { ok: false as const, reason: 'kvkk_required' as const }
  if (!p.salesContractConsent) return { ok: false as const, reason: 'sales_contract_required' as const }
  if (!p.earlyStartConsent) return { ok: false as const, reason: 'early_start_required' as const }

  // The unauthenticated write — throttle per studio so the public form can't be spammed into bogus
  // PaymentIntents / members (12/hour is far above any real buyer).
  if (!(await allowRate(p.studioId, 'uyelik_checkout', 12, 60 * 60 * 1000))) return { ok: false as const, reason: 'rate_limited' as const }

  const product = await new FirestoreCatalogRepository(adminDb()).getProduct(ctx, p.productId as ProductId)
  if (!product || !product.active || !product.onlineSellable) return { ok: false as const, reason: 'unavailable' as const }

  const phone = normalizePhone(p.buyerPhone)
  if (!phone.ok) return { ok: false as const, reason: 'invalid_phone' as const }

  const { provider, config } = await paymentProviderFor(ctx)
  if (!provider.configured) return { ok: false as const, reason: 'not_configured' as const }

  const settings = await new FirestoreSchedulingRepository(adminDb()).getStudioSettings(ctx)
  const amount = money(productPrices(product, settings?.paymentSurcharge).cardKurus)
  const maxInstallments = settings?.paymentSurcharge?.maxInstallments ?? 3

  const nowMs = systemClock.now()
  const nowTr = new Date(nowMs + 3 * 3_600_000)
  const validFrom = nowTr.toISOString().slice(0, 10)
  const validUntil = product.durationDays > 0 ? new Date(nowTr.getTime() + product.durationDays * 86_400_000).toISOString().slice(0, 10) : null
  const email = p.buyerEmail ? p.buyerEmail : null

  const providerRef = randomUUID().replace(/-/g, '')
  const id = `pin_${providerRef.slice(0, 20)}`
  const intent: PaymentIntent = {
    id,
    studioId: ctx.studioId,
    memberId: 'unattributed', // resolved (found-or-created) on the callback, from the buyer context
    saleId: `sal_${providerRef.slice(0, 20)}`,
    purpose: 'public_membership',
    amount,
    provider: config.provider,
    flow: 'link',
    providerRef,
    redirectUrl: null,
    idempotencyKey: providerRef,
    status: 'draft',
    context: {
      productId: product.id as string,
      priceAgreedKurus: amount.amount,
      validFrom,
      validUntil,
      buyerName: p.buyerName.trim(),
      buyerPhone: phone.value.e164,
      buyerEmail: email,
      kvkkConsentAt: new Date(nowMs).toISOString(),
      consents: [
        { key: 'kvkk', version: LEGAL_DOCS.kvkk.version, acceptedAt: new Date(nowMs).toISOString() },
        { key: 'distance_sales', version: LEGAL_DOCS.distance_sales.version, acceptedAt: new Date(nowMs).toISOString() },
        { key: 'preinfo', version: LEGAL_DOCS.preinfo.version, acceptedAt: new Date(nowMs).toISOString() },
        { key: 'early_start', version: LEGAL_DOCS.early_start.version, acceptedAt: new Date(nowMs).toISOString() },
        // The optional one is recorded ONLY when actually given. An unticked box is not a consent
        // with `accepted: false`; it is the absence of a consent, and writing a row for it invites
        // somebody to later read the row and not the value.
        ...(p.marketingConsent
          ? [{ key: 'marketing', version: LEGAL_DOCS.marketing.version, acceptedAt: new Date(nowMs).toISOString() }]
          : []),
      ],
      note: 'Online üyelik satışı',
      ...(p.acquisition?.source || p.acquisition?.referrer
        ? { acquisition: { source: p.acquisition.source ?? null, referrer: p.acquisition.referrer ?? null } }
        : {}),
    },
    expiresAt: null,
    failureReason: null,
    refundedAmount: money(0),
    createdBy: ctx.actor,
    createdAt: instant(nowMs),
    updatedAt: instant(nowMs),
  }
  const created = decideCreatePaymentIntent(dctx(ctx), intent)
  await intentRepo().saveIntent(ctx, created.next, created.events)

  const checkout = await provider.createCheckout('link', {
    intentId: id,
    providerRef,
    amount,
    itemName: product.name,
    memberName: p.buyerName.trim(),
    memberEmail: email,
    memberPhone: phone.value.e164,
    userIp: '85.34.78.112',
    ...returnUrls(config, ctx.studioId as string, providerRef, {
      ok: `${baseUrl(config)}/uyelik?s=${ctx.studioId}`,
      fail: `${baseUrl(config)}/uyelik?s=${ctx.studioId}`,
    }),
    callbackUrl: callbackUrl(ctx, config),
    testMode: config.testMode,
    expiresInSeconds: 30 * 60,
    maxInstallment: maxInstallments,
  })
  if (!checkout.ok || !checkout.redirectUrl) {
    // The provider's own error code, in the log. Without it a failed checkout is indistinguishable
    // from a broken button — which is exactly how the first TAMI attempt looked from the outside.
    console.warn('[checkout] refused', { provider: config.provider, testMode: config.testMode, code: checkout.ok ? 'no_redirect_url' : checkout.errorCode })
    return { ok: false as const, reason: 'checkout_failed' as const }
  }

  const session = decideSessionCreated(dctx(ctx), created.next, checkout.redirectUrl, checkout.expiresAt ? instant(checkout.expiresAt) : null)
  await intentRepo().saveIntent(ctx, session.next, session.events)
  return { ok: true as const, redirectUrl: checkout.redirectUrl }
}

/**
 * Where the provider sends her when the hosted page is done.
 *
 * For PAYTR these are cosmetic: the grant happens on a signed server-to-server callback and the
 * redirect is just where she lands. For TAMI they are load-bearing — TAMI never calls us, so this
 * return is the ONLY moment we learn to go and ask whether the order was paid. Sending her straight
 * to `/portal` under TAMI would take her money and never credit her.
 *
 * `back` is where she should end up AFTER we have asked. The endpoint redirects her there with
 * `?ok=1` or `?fail=1`, so every screen keeps the arrival it already handles.
 */
function returnUrls(
  config: { callbackUrl: string; provider: PaymentProviderId },
  studioId: string,
  providerRef: string,
  back: { ok: string; fail: string },
): { okUrl: string; failUrl: string } {
  if (config.provider !== 'tami') return { okUrl: back.ok, failUrl: back.fail }
  const wrap = (dest: string) =>
    `${baseUrl(config)}/api/payments/tami/return?s=${encodeURIComponent(studioId)}` +
    `&orderId=${encodeURIComponent(providerRef)}&back=${encodeURIComponent(dest)}`
  // Both sides go through the query. Tami does not currently redirect on failure, but if it ever
  // does, a "failed" arrival is still only a claim — the query is what decides either way.
  return { okUrl: wrap(back.ok), failUrl: wrap(back.fail) }
}

function baseUrl(config: { callbackUrl: string }): string {
  try {
    return new URL(config.callbackUrl).origin
  } catch {
    return ''
  }
}
function callbackUrl(ctx: TenantContext, config: { callbackUrl: string }): string {
  // sid rides in the PATH, not a query string: PAYTR does not reliably call back a callback_link that
  // carries a `?…` query, so the link would be created but no notification ever sent. `…/callback/{sid}`.
  const base = config.callbackUrl || `${baseUrl(config)}/api/payments/paytr/callback`
  const clean = (base.split('?')[0] ?? base).replace(/\/+$/, '')
  return `${clean}/${ctx.studioId}`
}

// COMPLETION and the PAYTR callback handler live in `../payment-callback` (a plain server module, NOT
// `'use server'`): they grant a package from a caller-supplied ctx/intent/verdict and must never be a
// public Server-Action endpoint. See that file for why.

export interface PaymentIntentRow {
  readonly id: string
  readonly purpose: string
  readonly amountKurus: number
  readonly status: string
  readonly provider: string
  readonly providerRef: string
  readonly flow: string
  readonly createdAt: number
}

export async function listMemberPaymentIntentsAction(input: unknown): Promise<readonly PaymentIntentRow[]> {
  const p = z.object({ memberId: nonEmpty }).parse(input)
  const ctx = await requireTenantContext(OPS)
  const intents = await intentRepo().listByMember(ctx, p.memberId)
  return intents.map((i) => ({
    id: i.id,
    purpose: i.purpose,
    amountKurus: i.amount.amount,
    status: i.status,
    provider: i.provider,
    providerRef: i.providerRef,
    flow: i.flow,
    createdAt: i.createdAt as number,
  }))
}

// ── Refund a PAYTR payment (Plus Phase 6, §12). Owner only. Requests the refund at the provider;
//    a refund is a NEW event, never an edit — over-refund is refused. When the provider is not
//    configured, the STATE model is complete but nothing is faked: configuration_required. The
//    ledger reversal (the finance Payment) is the owner's existing finance refund, matched by
//    providerRef. ──
export async function refundPaymentIntentAction(input: unknown) {
  const p = z.object({ intentId: nonEmpty, amountKurus: z.number().int().min(1), reason: nonEmpty }).parse(input)
  const ctx = await requireTenantContext(OWNER)
  const intent = await intentRepo().getIntent(ctx, p.intentId)
  if (!intent) return { ok: false as const, error: { code: 'payment_ref_mismatch' as const } }

  const requested = decideRequestRefund(dctx(ctx), intent, money(p.amountKurus), p.reason)
  if (!requested.ok) return requested
  await intentRepo().saveIntent(ctx, requested.value.next, requested.value.events)

  // The money went out through the provider THIS INTENT names, and that is the only place it can
  // come back from. Using the studio's current setting would send a PAYTR order id to TAMI.
  const { provider } = await paymentProviderFor(ctx, intent.provider)
  if (!provider.configured) return { ok: false as const, error: { code: 'payment_provider_not_configured' as const } }

  const res = await provider.refund({ providerRef: intent.providerRef, amount: money(p.amountKurus) })
  if (!res.ok) return { ok: false as const, error: { code: 'payment_not_refundable' as const }, providerError: res.errorCode }

  const confirmed = decideRefundConfirmed(dctx(ctx), requested.value.next, money(p.amountKurus), p.reason)
  await intentRepo().saveIntent(ctx, confirmed.next, confirmed.events)
  return { ok: true as const }
}

// ── ONLINE SATIŞ: the desk's side of a public purchase (owner, 2026-08-05) ───────────────────
//
// Thin by design: the guard is here, the work is in `../online-sale` (a plain module — grants must
// never be reachable as a Server Action endpoint). Reception and the owner only; a trainer has no
// business creating memberships or moving money.
export async function listPendingOnlineSalesAction() {
  const ctx = await requireTenantContext(OPS)
  return listPendingOnlineSales(ctx)
}

export async function fulfilOnlineSaleAction(input: unknown) {
  const p = z.object({ intentId: nonEmpty, memberId: z.string().trim().min(1).nullable().optional() }).parse(input)
  const ctx = await requireTenantContext(OPS)
  return fulfilOnlineSale(ctx, { intentId: p.intentId, memberId: p.memberId ?? null })
}
