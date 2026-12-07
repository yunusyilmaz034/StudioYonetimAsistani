import { createHmac } from 'node:crypto'

import { money, type Money } from '../../../shared'
import type {
  CallbackVerification,
  CheckoutResult,
  CreateCheckoutInput,
  PaymentProviderPort,
  RefundInput,
  RefundResult,
} from '../application/ports'
import type { PaymentFlow } from '../domain/types'

// ── PAYTR ADAPTER (Plus Phase 6, https://dev.paytr.com/). ────────────────────────────────────
//
// The one place PAYTR is spoken. Everything above it talks the PaymentProvider PORT; swapping to
// another provider (or a BSP) is a new adapter, nothing else. Card data NEVER passes through here —
// PAYTR's hosted iframe/link collects it; we only ever send an amount and a reference, and receive a
// server-to-server callback we HASH-VERIFY.
//
// The hash formulas follow PAYTR's documented iFrame + Link APIs. They are the security core: a token
// the merchant cannot forge, and a callback the merchant can verify. ⚠ When real credentials arrive,
// verify these against the official iFrame API zip before going live (they are the canonical forms).
//
// Secrets (merchant_key, merchant_salt) come from Secret Manager and live ONLY in this adapter's
// config — never in the repo, a log, the UI, or an event payload (owner, §1).

export interface PaytrConfig {
  readonly merchantId: string
  readonly merchantKey: string
  readonly merchantSalt: string
  readonly testMode: boolean
  // Peşin fiyatına taksit (owner, 2026-12-07: "kk komisyonunu biz üstlenecez, müşteri yalnızca paket
  // tutarını görecek"). Studio DATA (`settings/paymentProvider.pftInstallments`), never a literal. The
  // PAYTR panel setting does NOT reach links created through the Link API — each link carries its own
  // `pft`, which is why a 22.000 ₺ link quoted 24.202,42 ₺ at 3 instalments on 2026-11-16. Absent / < 2
  // ⇒ no `pft` is sent and the bank's vade farkı applies, as before.
  readonly pftInstallments?: number
}

const TOKEN_URL = 'https://www.paytr.com/odeme/api/get-token'
const LINK_CREATE_URL = 'https://www.paytr.com/odeme/api/link/create'
const REFUND_URL = 'https://www.paytr.com/odeme/api/iade'
const IFRAME_BASE = 'https://www.paytr.com/odeme/guvenli/'

const b64hmac = (key: string, data: string): string => createHmac('sha256', key).update(data, 'utf8').digest('base64')
const lira = (m: Money): string => (m.amount / 100).toFixed(2)

export class PaytrProvider implements PaymentProviderPort {
  readonly id = 'paytr' as const
  readonly configured = true

  constructor(
    private readonly config: PaytrConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async createCheckout(flow: PaymentFlow, input: CreateCheckoutInput): Promise<CheckoutResult> {
    return flow === 'link' ? this.createLink(input) : this.createPosSession(input)
  }

  // ── Sanal POS (iFrame API, get-token). ──
  private async createPosSession(input: CreateCheckoutInput): Promise<CheckoutResult> {
    const { merchantId, merchantKey, merchantSalt, testMode } = this.config
    const paymentAmount = String(input.amount.amount) // kuruş, integer
    const testFlag = testMode ? '1' : '0'
    // PAYTR: no_installment='1' forbids installments (single payment) and then max_installment MUST be
    // '0'; otherwise no_installment='0' and max_installment is the cap ('0' = provider default).
    const noInstallment = input.maxInstallment === 1 ? '1' : '0'
    const maxInstallment = input.maxInstallment <= 1 ? '0' : String(input.maxInstallment)
    const currency = 'TL'
    // A single-line basket: [[name, unitPriceTL, count]]. base64(JSON).
    const basket = Buffer.from(JSON.stringify([[input.itemName, lira(input.amount), 1]]), 'utf8').toString('base64')

    // ONE email, used in both the hash and the body. This line is load-bearing: the token signs the
    // e-mail, so a hash computed over '' while the body carries a placeholder is a token PAYTR cannot
    // verify — and a member with no e-mail address could then never pay by card at the desk. It cost a
    // live evening on 2026-08-05, and PAYTR's own answer was an EMPTY response body (see debug_on).
    const email = input.memberEmail ?? 'noreply@example.com'

    // paytr_token = base64( HMAC_SHA256( merchant_id + user_ip + merchant_oid + email + payment_amount
    //   + user_basket + no_installment + max_installment + currency + test_mode + merchant_salt, key ) )
    const hashStr =
      merchantId +
      input.userIp +
      input.providerRef +
      email +
      paymentAmount +
      basket +
      noInstallment +
      maxInstallment +
      currency +
      testFlag +
      merchantSalt
    const paytrToken = b64hmac(merchantKey, hashStr)

    const body = new URLSearchParams({
      merchant_id: merchantId,
      user_ip: input.userIp,
      merchant_oid: input.providerRef,
      email,
      payment_amount: paymentAmount,
      paytr_token: paytrToken,
      user_basket: basket,
      // Always on, deliberately against PAYTR's "use 0 in production" advice. With debug_on='0' a
      // rejected token comes back as a ZERO-BYTE body — no status, no reason — so every possible
      // failure looks identical in our logs and the desk gets one useless sentence. It changes the
      // error text PAYTR returns TO US and nothing the cardholder sees; the response is consumed
      // server-side and never rendered.
      debug_on: '1',
      no_installment: noInstallment,
      max_installment: maxInstallment,
      user_name: input.memberName,
      user_address: '-',
      user_phone: input.memberPhone ?? '-',
      merchant_ok_url: input.okUrl,
      merchant_fail_url: input.failUrl,
      timeout_limit: String(Math.max(1, Math.round(input.expiresInSeconds / 60))),
      currency,
      test_mode: testFlag,
    })

    try {
      const res = await this.fetchImpl(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
      // Read the body as TEXT first. `res.json()` on an empty or non-JSON body throws, and catching
      // that into `{}` erases the only evidence there was — which is how a zero-byte reply became the
      // generic "paytr_token_failed" that told nobody anything.
      const text = await res.text().catch(() => '')
      let json: { status?: string; token?: string; reason?: string } = {}
      try {
        json = JSON.parse(text) as typeof json
      } catch {
        return { ok: false, configured: true, errorCode: `paytr_bad_response_http_${res.status}_${text.length}b` }
      }
      if (json.status === 'success' && json.token) {
        return { ok: true, configured: true, redirectUrl: IFRAME_BASE + json.token, token: json.token }
      }
      return { ok: false, configured: true, errorCode: json.reason ?? 'paytr_token_failed' }
    } catch {
      return { ok: false, configured: true, errorCode: 'network_error' }
    }
  }

  // ── Link ile Ödeme (Link API, create). ──
  private async createLink(input: CreateCheckoutInput): Promise<CheckoutResult> {
    const { merchantId, merchantKey, merchantSalt, testMode } = this.config
    const price = String(input.amount.amount) // kuruş
    // paytr_token = base64( HMAC_SHA256( name + price + currency + max_installment + link_type + lang
    //   + min_count + merchant_salt, key ) ) — the documented Link-create order.
    const currency = 'TL'
    // The installment cap. The Link API REJECTS '0' ("Zorunlu alan degeri gecersiz: max_installment") —
    // unlike the iFrame token API, its minimum is 1. So "tek çekim" is '1' (single, no installment), and a
    // higher cap is that number. Verified against the live create endpoint: '0' fails, '1' and '12' succeed.
    const maxInstallment = String(Math.max(1, Math.floor(input.maxInstallment)))
    const linkType = 'product'
    const lang = 'tr'
    const minCount = '1'
    // Official Link-create token order (PAYTR docs, Create sample): name + price + currency +
    // max_installment + link_type + lang, THEN min_count for a `product` link, or the buyer e-mail for a
    // `collection` link — NEVER both, then merchant_salt. A product link must not carry the e-mail in the
    // token OR the body; adding it (even when the member happens to have one) breaks the hash → PAYTR
    // rejects the create. The hash MUST match the body exactly.
    const isCollection: boolean = linkType !== 'product'
    const email = isCollection ? (input.memberEmail ?? '') : ''
    const required = input.itemName + price + currency + maxInstallment + linkType + lang + (isCollection ? email : minCount)
    const paytrToken = b64hmac(merchantKey, required + merchantSalt)

    const body = new URLSearchParams({
      merchant_id: merchantId,
      name: input.itemName,
      price,
      currency,
      max_installment: maxInstallment,
      link_type: linkType,
      lang,
      min_count: minCount,
      email,
      callback_link: input.callbackUrl,
      callback_id: input.providerRef,
      debug_on: testMode ? '1' : '0',
      paytr_token: paytrToken,
    })
    // `pft` is NOT part of the token (PAYTR Link-create docs). Every count up to it is interest-free and
    // its commission is taken from the studio. Capped at the link's own max: offering a 6-instalment
    // interest-free plan on a 3-instalment link is meaningless, and a tek çekim link sends none.
    const pft = Math.min(Math.floor(this.config.pftInstallments ?? 0), Number(maxInstallment), 12)
    if (pft >= 2) body.set('pft', String(pft))

    try {
      const res = await this.fetchImpl(LINK_CREATE_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
      // PAYTR's Link API reports failure as `{status:'error', err_msg}` (not `reason`, which the iFrame
      // token API uses). Read err_msg first so the real cause surfaces instead of a generic fallback.
      const json = (await res.json().catch(() => ({}))) as { status?: string; link?: string; reason?: string; err_msg?: string }
      if (json.status === 'success' && json.link) return { ok: true, configured: true, redirectUrl: json.link }
      return { ok: false, configured: true, errorCode: json.err_msg ?? json.reason ?? 'paytr_link_failed' }
    } catch {
      return { ok: false, configured: true, errorCode: 'network_error' }
    }
  }

  // ── Callback verification (notification hash). ──
  // The two PAYTR APIs sign the notification DIFFERENTLY, and getting it wrong means a real payment
  // never completes:
  //   • iFrame: hash = base64( HMAC_SHA256( merchant_oid + merchant_salt + status + total_amount, key ) )
  //     — our reference is `merchant_oid` (we set it to our providerRef when we created the session).
  //   • Link:   hash = base64( HMAC_SHA256( callback_id + merchant_oid + merchant_salt + status + total_amount, key ) )
  //     — here `merchant_oid` is PAYTR's own order id and `callback_id` is OUR reference (we sent it as
  //     callback_id at link creation). The Link API only ever posts a SUCCESS callback.
  // We detect the Link callback by the presence of `callback_id`, verify with the matching formula, and
  // return OUR reference either way. Reject on ANY mismatch — an unverified callback is never a grant (§9).
  verifyCallback(fields: Readonly<Record<string, string>>): CallbackVerification {
    const merchantOid = fields.merchant_oid ?? ''
    const callbackId = fields.callback_id ?? ''
    const status = fields.status ?? ''
    const totalAmount = fields.total_amount ?? ''
    const posted = fields.hash ?? ''
    const isLink = callbackId !== ''
    const salt = this.config.merchantSalt
    const hashBase = isLink
      ? callbackId + merchantOid + salt + status + totalAmount
      : merchantOid + salt + status + totalAmount
    const expected = b64hmac(this.config.merchantKey, hashBase)
    if (!posted || posted !== expected) return { valid: false }
    // Our intent is keyed by the reference WE chose: callback_id for a Link, merchant_oid for the iFrame.
    const ourRef = isLink ? callbackId : merchantOid
    if (status === 'success') {
      // total_amount is in kuruş, integer.
      const amount = Number(totalAmount)
      if (!Number.isInteger(amount) || amount < 0) return { valid: false }
      return { valid: true, providerRef: ourRef, status: 'success', paidAmount: money(amount) }
    }
    return { valid: true, providerRef: ourRef, status: 'failed', failureCode: fields.failed_reason_code ?? 'failed' }
  }

  // ── Refund (iade). ──
  async refund(input: RefundInput): Promise<RefundResult> {
    const { merchantId, merchantKey, merchantSalt } = this.config
    const returnAmount = lira(input.amount) // PAYTR iade expects TL with two decimals
    const paytrToken = b64hmac(merchantKey, merchantId + input.providerRef + returnAmount + merchantSalt)
    const body = new URLSearchParams({
      merchant_id: merchantId,
      merchant_oid: input.providerRef,
      return_amount: returnAmount,
      paytr_token: paytrToken,
    })
    try {
      const res = await this.fetchImpl(REFUND_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
      const json = (await res.json().catch(() => ({}))) as { status?: string; err_msg?: string }
      return json.status === 'success'
        ? { ok: true, configured: true, providerRef: input.providerRef }
        : { ok: false, configured: true, errorCode: json.err_msg ?? 'paytr_refund_failed' }
    } catch {
      return { ok: false, configured: true, errorCode: 'network_error' }
    }
  }
}

// The "not configured" provider — every method is honest: no session, no fake success. The flow shows
// `configuration_required` and the owner is told to connect PAYTR in Ayarlar › Entegrasyonlar.
export class UnconfiguredPaymentProvider implements PaymentProviderPort {
  readonly id = 'paytr' as const
  readonly configured = false
  async createCheckout(): Promise<CheckoutResult> {
    return { ok: false, configured: false, errorCode: 'configuration_required' }
  }
  verifyCallback(): CallbackVerification {
    return { valid: false }
  }
  async refund(): Promise<RefundResult> {
    return { ok: false, configured: false, errorCode: 'configuration_required' }
  }
}

export function paytrProvider(config: PaytrConfig | null, fetchImpl: typeof fetch = fetch): PaymentProviderPort {
  return config ? new PaytrProvider(config, fetchImpl) : new UnconfiguredPaymentProvider()
}
