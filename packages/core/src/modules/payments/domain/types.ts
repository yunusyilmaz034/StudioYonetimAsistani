import type { ActorRef, Instant, Money, StudioId } from '../../../shared'

// ── PAYMENTS (Plus Phase 6, Doc 26/27 · PAYTR). ──────────────────────────────────────────────
//
//   SALE (open)  →  PAYMENT INTENT  →  PROVIDER SESSION/LINK  →  CALLBACK  →  RESULT  →  COMPLETION
//
// The PaymentIntent is the ONLY thing that talks to a payment provider. The domain never asserts a
// payment succeeded because a browser came back to a success URL — a browser is not a trusted source
// (a card can fail after the redirect). The truth is the provider's server-to-server CALLBACK, hash-
// verified, idempotent, amount-checked. Until then the intent is `awaiting_payment`, the sale is
// `open`, and NOTHING is granted. Card data never enters this system — only a provider reference.

// The central, provider-independent payment status (spec §2). PAYTR's own statuses are mapped to
// these in the adapter; the domain and UI never read a raw provider status.
export type PaymentStatus =
  | 'draft' // built, not yet sent to a provider
  | 'awaiting_payment' // a session/link exists; we are waiting for the member to pay
  | 'processing' // the provider is working on it (or the callback is mid-flight)
  | 'paid' // the CALLBACK confirmed it — the only status that grants anything
  | 'failed' // the provider declined it
  | 'expired' // the session/link timed out unpaid
  | 'cancelled' // a human stopped it before payment
  | 'refund_pending' // a refund was requested, not yet confirmed by the provider
  | 'partially_refunded'
  | 'refunded'
  | 'disputed' // a chargeback / provider dispute
  | 'manual_review' // reconciliation could not resolve it automatically — a human must look

// What the money buys — used to complete the right thing on success.
// `public_membership` — a self-service purchase from the public sales page by a customer who may not
// yet be a member. The buyer's details ride in the context (buyerName/buyerPhone/buyerEmail/kvkkConsent);
// the callback finds-or-creates the member, grants the package, and invites her.
export type PaymentPurpose = 'package' | 'renewal' | 'product' | 'collection' | 'wallet_topup' | 'public_membership'

// Sanal POS (an iframe/redirect) vs a shareable payment link.
export type PaymentFlow = 'pos' | 'link'

// Widened for TAMI (2026-08-17). Additive: it appears in `payment_intent.created`, so every event
// already written stays valid and needs no upcaster — a reader that knows 'paytr' still reads them.
export type PaymentProviderId = 'paytr' | 'tami'

// The context the callback needs to COMPLETE the sale, frozen at intent creation so completion never
// re-derives a price or a product from a catalogue that may have changed since (spec §16). No card
// data, ever — only ids and the amount already agreed.
export type PaymentIntentContext = {
  // For a package / renewal — the product to grant and the subscription parameters, snapshotted at
  // intent creation so completion never re-derives a price (§16). The PRICE is `PaymentIntent.amount`;
  // these are the rest of the grant.
  readonly productId?: string
  readonly entitlementId?: string // renewal: the membership being renewed (informational)
  readonly priceAgreedKurus?: number // the agreed line price, locked at intent time
  readonly validFrom?: string // LocalDate — when the granted package should start
  readonly validUntil?: string | null
  readonly creditOverride?: number | null
  // Hibrit demet (v1.30): per-component credit/entry counts the admin edited at the desk, index-aligned
  // to the product's components. Absent ⇒ each component keeps its catalogue default.
  readonly componentOverrides?: readonly (number | null)[]
  readonly startAfterCurrent?: boolean // renewal: begin when the current package ends
  readonly note?: string
  // For a retail/product sale — the lines to settle. { retailProductId, description, quantity, unitPriceKurus }.
  readonly lines?: readonly {
    readonly retailProductId: string | null
    readonly description: string
    readonly quantity: number
    readonly unitPriceKurus: number
  }[]
  // For a shareable payment-link collection (PF-37, purpose 'collection') — the buyer's OWN details,
  // collected on our public page (never from PAYTR), so the callback can create an unattributed
  // PaytrCollection. No PII reaches the event; it lives on the collection state written from here.
  readonly linkId?: string
  readonly buyerName?: string
  readonly buyerPhone?: string
  readonly installments?: number
  // For a PUBLIC self-service membership purchase ('public_membership') — the buyer's e-mail and her
  // KVKK consent, captured on our public page. The callback creates the member (if new) from these +
  // buyerName/buyerPhone. State only; never part of an event payload (#6).
  readonly buyerEmail?: string | null
  readonly kvkkConsentAt?: string // ISO instant the consent checkbox was ticked
  // Every legal acceptance made at this checkout, each naming the DOCUMENT and its VERSION. A consent
  // that does not name a version proves nothing: the text changes, and "she accepted the terms" stops
  // meaning anything the moment the terms are edited. Stored on the intent because that is the record
  // of the transaction the consent belongs to, and copied onto the member when the sale is fulfilled
  // so it can be answered from the member's own file years later. State only — never in an event (#6).
  readonly consents?: readonly {
    readonly key: string // LegalDocKey — 'distance_sales' | 'preinfo' | 'marketing' | 'early_start' | …
    readonly version: string
    readonly acceptedAt: string // ISO instant
  }[]
  // For an ATTRIBUTED member collection (reception's "Linkle Ödeme" package sale) — the branch the
  // verified money is posted to. Its ABSENCE of a linkId (with a real memberId) is what tells the
  // callback to settle it as the member's own payment (kasa + clear her debt) rather than an
  // unattributed PF-37 collection. State only — never part of an event payload.
  readonly branchId?: string
  // FAZ AG-1 (Doc 37) — where a public buyer came from: `?utm_source=` and the referring HOST. A marketing
  // signal on the intent (state, not an event), never a decision input. Absent on older intents.
  readonly acquisition?: { readonly source: string | null; readonly referrer: string | null }
}

export type PaymentIntent = {
  readonly id: string
  readonly studioId: StudioId
  readonly memberId: string
  readonly saleId: string // the OPEN sale this pays — created before the provider is called
  readonly purpose: PaymentPurpose
  readonly amount: Money // recomputed on the server from the sale; never the client's number
  readonly provider: PaymentProviderId
  readonly flow: PaymentFlow
  // The provider's reference for THIS intent — for PAYTR the `merchant_oid` we send and it echoes on
  // the callback. It is how a callback is matched back to an intent. Set at creation; the callback
  // must match it.
  readonly providerRef: string
  // The provider's session token / payment link, once created. Never a secret.
  readonly redirectUrl: string | null
  readonly idempotencyKey: string // one logical payment; a retried create must not double-charge
  readonly status: PaymentStatus
  readonly context: PaymentIntentContext
  readonly expiresAt: Instant | null
  readonly failureReason: string | null
  readonly refundedAmount: Money // net refunded so far (ledger-derived companion on the intent)
  /**
   * What the card was ACTUALLY charged, from PAYTR's callback (`total_amount`) — more than `amount` when
   * the customer chose instalments and carried the bank's commission. Not revenue (that stays `amount`);
   * it is what the e-Arşiv is cut for (owner, 2026-11-05: "komisyon oranıyla biz kesiyoruz"). The same
   * fact `payment_intent.succeeded.paidAmount` records; null until paid, and on intents paid before
   * 2026-11-05 until the backfill script copies it from that event.
   */
  readonly paidAmount?: Money | null
  // ── ONLINE SATIŞ (owner, 2026-08-05) ──
  // A public purchase is money from someone the studio has not met, so the package is NOT granted by
  // the callback: reception decides who she is first. These two record that the decision was taken.
  // `fulfilledAt === null` on a PAID public purchase is precisely the "money in, nothing delivered"
  // state the dashboard has to shout about — and the guard that stops a second grant.
  //
  // Absent (undefined) on every intent written before this existed and on every purpose that
  // completes in the callback; they are read as "not applicable", never as "unfulfilled".
  readonly fulfilledAt?: Instant | null
  readonly fulfilledMemberId?: string | null
  readonly createdBy: ActorRef
  readonly createdAt: Instant
  readonly updatedAt: Instant
}

// The verified outcome of a provider callback (produced by the adapter after hash + amount + tenant
// checks). The domain acts ONLY on this — never on raw callback fields.
export type CallbackVerdict =
  | { readonly ok: true; readonly providerRef: string; readonly paidAmount: Money }
  | { readonly ok: false; readonly providerRef: string; readonly reason: string }

// Whether a status is terminal (no further provider action expected).
export function isTerminalPaymentStatus(s: PaymentStatus): boolean {
  return s === 'paid' || s === 'failed' || s === 'expired' || s === 'cancelled' || s === 'refunded'
}
