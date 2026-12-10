import type { BranchId, Instant, ReservationOverride } from '../../shared'

export const MEMBER_REGISTERED = 'member.registered'
export const MEMBER_PROFILE_UPDATED = 'member.profile_updated'
export const MEMBER_DEACTIVATED = 'member.deactivated'

// ── "Kısıtlı Üyelik" (Plus Phase 3) ──────────────────────────────────────────────────────────
// A member restriction is an override of the package rules, set/cleared by staff. Like the erasure
// reason, the WHY is a CLOSED ENUM in the log; the free-text `note` a human writes lives on member
// STATE, never here. The structured `rules` are PII-free (weekdays, hour windows, counts) and are
// safe to record — they are what makes "why was she refused?" answerable from the log.
export const MEMBER_RESTRICTION_SET = 'member.restriction_set'
export const MEMBER_RESTRICTION_CLEARED = 'member.restriction_cleared'
// The WHY of a restriction — a closed enum (like the erasure reason), so the log stays analysable
// and free of the PII a free-text reason could smuggle in. VIP/corporate/promotional loosen; problem
// tightens; other is the escape hatch. Lives here (not on the Member) so events.ts imports nothing
// from domain/member — that would be a cycle.
// Plus Phase 4 — the owner's closed set. `health` is a CATEGORY, not a health record: it says "this
// override exists for a health reason", never what the condition is (that would be sensitive PII, and
// it stays out of the log entirely — the free-text note lives on state and can be erased).
export const RestrictionReasons = ['vip', 'corporate', 'promotional', 'complaint_compensation', 'health', 'other'] as const
export type RestrictionReason = (typeof RestrictionReasons)[number]

// v1.21 — the member portal. `member.invited` is emitted by STAFF; the other two by the MEMBER
// herself (actor: { type: 'member' }), which is the entire point of the actor taxonomy: her
// first login is attributable to her, not to the receptionist who wasn't there.
export const MEMBER_INVITED = 'member.invited'
export const MEMBER_PORTAL_ACTIVATED = 'member.portal_activated'
export const MEMBER_PORTAL_LOGIN = 'member.portal_login'

// v1.26 — KVKK/GDPR erasure (owner, 2026-07-13 · AD-67).
//
// The one act that DELETES identity, and it must therefore be the most carefully logged act in the
// system: a deletion nobody recorded is indistinguishable from a deletion somebody did to hide
// something. So the log keeps the *fact* of the erasure — permanently, anonymously — while the
// identity it erased is gone from state.
//
// **The reason is a CLOSED ENUM, and that is not tidiness.** A free-text reason is the last place
// PII can hide in an immutable log ("Ayşe Yılmaz'ın avukatı aradı"), and the log is forever. The
// enum makes the erasure analysable; a `note` — where a human explains — lives on the member's
// tombstone in STATE, where it can itself be erased.
// v1.28 — the signed-document archive (owner, 2026-07-17).
//
// Reception photographs the signed membership contract / KVKK notice / explicit-consent form with the
// tablet camera and archives the images against the member. The IMAGE is dense PII (name, TC kimlik,
// signature, address) and lives in private Storage — NEVER here. The event records only that a
// document of a given KIND was archived, and how many pages; the storagePath, the file, and every
// pixel stay out of the log (#6). This is what lets KVKK erasure delete the images and leave the log
// balancing (the purger empties the Storage prefix + the metadata subcollection).
export const MEMBER_DOCUMENT_ADDED = 'member.document_added'
export const MEMBER_DOCUMENT_REMOVED = 'member.document_removed'

// The KIND is a CLOSED ENUM, not free text — these three are legally distinct instruments
// (the membership contract, the KVKK aydınlatma notice, the açık rıza consent) and the enum keeps the
// log analysable and free of any label a human could smuggle PII into. Extending it later is additive.
export const DocumentKinds = ['membership_contract', 'kvkk_consent', 'explicit_consent'] as const
export type DocumentKind = (typeof DocumentKinds)[number]

export const MEMBER_ERASED = 'member.erased'
// She asked, from her own phone, to have her account deleted (App Store guideline 5.1.1(v),
// 2026-07-27). Distinct from `member.erased`: this is the REQUEST and the moment her access ended,
// not the erasure itself — see the payload note below.
export const MEMBER_DELETION_REQUESTED = 'member.deletion_requested'

// KVKK onay ekranı (owner, 2026-12-10). The member, from her own phone, confirms she read the
// aydınlatma notice and grants or withholds each açık rıza SEPARATELY. One event type covers giving,
// changing and withdrawing — the payload is always the full picture at that moment, so the latest event
// answers "what had she agreed to, under which text, and when" without replaying a history.
//
// Versions, not texts: the payload names WHICH version of each legal document she saw (the texts live
// in the web app's legal registry). No PII — booleans and version strings only (#6).
export const MEMBER_CONSENT_RECORDED = 'member.consent_recorded'
export const ErasureReasons = [
  'kvkk_request',
  'duplicate',
  'test_data',
  'legal_requirement',
  'owner_request',
] as const
export type ErasureReason = (typeof ErasureReasons)[number]

// No PII in any payload (I-13). member.registered carries no name; the identity is
// in /members. member.profile_updated carries changed field NAMES only (AD-25).
// (Type aliases, not interfaces, so they satisfy the EventPayload `Record` shape.)
export type MemberRegisteredPayload = {
  readonly homeBranchId: BranchId | null
  readonly joinedAt: Instant
}

export type MemberProfileUpdatedPayload = {
  readonly changedFields: readonly string[]
}

export type MemberDeactivatedPayload = {
  readonly reason: string
}

// The invite TOKEN is never in the payload — it is a bearer credential, and events are
// permanent (I-13 in spirit: a secret is worse than PII in an immutable log). What the log
// records is that an invite was issued and when it dies.
export type MemberInvitedPayload = {
  readonly expiresAt: Instant
}
export type MemberPortalActivatedPayload = Record<string, never>
export type MemberPortalLoginPayload = Record<string, never>

// The memberId is an OPAQUE id — it is already on every event she ever caused, and it now resolves
// to nobody. That is what erasure means here: not amnesia, but severing the link between behaviour
// and a person. No name, no phone, no e-mail, no free text. Ever.
export type MemberErasedPayload = {
  readonly memberId: string
  readonly reason: ErasureReason
  readonly erasedAt: Instant
}

// No image, no filename, no storagePath — only the opaque documentId, the closed-enum kind, and the
// page count. The pixels (and the PII on them) live in private Storage; a golden fixture asserts this
// payload never carries them.
export type MemberDocumentAddedPayload = {
  readonly documentId: string
  readonly kind: DocumentKind
  readonly pageCount: number
}
// A correction, never a silent delete (#9): a `reason` is mandatory, enforced in the domain.
export type MemberDocumentRemovedPayload = {
  readonly documentId: string
  readonly reason: string
}

// The structured rules DO enter the log (they are not PII); the note does NOT.
export type MemberRestrictionSetPayload = {
  readonly reason: RestrictionReason
  readonly rules: ReservationOverride
}
export type MemberRestrictionClearedPayload = {
  readonly reason: string
}

// No PII (I-13) — the request records that she asked and from where, never who she is.
//
// ── Why this is not simply `member.erased` ────────────────────────────────────────────────────
// Erasure is break-glass and platform-admin only (AD-67), for a reason that has not changed: her
// payments and invoices are the STUDIO's business records, with a statutory retention period, and a
// member must not be able to destroy them from a phone. What she can and must be able to do is end
// her relationship with the app — so this event marks the moment her ACCESS was revoked, which is
// immediate and irreversible, and opens the erasure for a human to complete under the retention
// rules. Apple's guideline requires the deletion to be INITIATED in the app; it explicitly allows
// keeping what law requires.
// `health` and `campaign` are each { granted, version }: a refusal is recorded as faithfully as a grant,
// because "she was asked and said no" is a different fact from "she was never asked".
export type ConsentChoice = { readonly granted: boolean; readonly version: string }
export type MemberConsentRecordedPayload = {
  readonly noticeVersion: string
  readonly health: ConsentChoice
  readonly campaign: ConsentChoice
  readonly source: 'member_app'
}

export type MemberDeletionRequestedPayload = {
  readonly source: 'member_app' | 'member_portal'
}
