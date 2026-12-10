import { newCorrelationId, type DomainError, type MemberId, type Result, type TenantContext } from '../../../shared'
import { decideRecordConsent } from '../domain/decide'
import type { MemberConsent } from '../domain/member'
import type { MemberConsentRecordedPayload } from '../events'
import type { MembersDeps } from './ports'

// KVKK onay ekranı (owner, 2026-12-10) — load → decide → write consent + event atomically. Called only
// from the member app with HER OWN context (actor: member); the domain refuses anyone else.
export async function recordMemberConsent(
  deps: MembersDeps,
  ctx: TenantContext,
  input: { readonly memberId: MemberId } & Omit<MemberConsentRecordedPayload, 'source'>,
): Promise<Result<{ recorded: boolean; consent: MemberConsent | null }, DomainError>> {
  const current = await deps.repo.findById(ctx, input.memberId)
  if (!current) throw new Error(`Member not found: ${input.memberId}`)
  const decided = decideRecordConsent(
    { studioId: ctx.studioId, actor: ctx.actor, now: deps.clock.now(), correlationId: newCorrelationId(), source: 'member_app' },
    current,
    { noticeVersion: input.noticeVersion, health: input.health, campaign: input.campaign },
  )
  if (!decided.ok) return decided
  if (decided.value.events.length === 0) return { ok: true, value: { recorded: false, consent: current.consent ?? null } }
  await deps.repo.recordConsent(ctx, decided.value.next, decided.value.events)
  return { ok: true, value: { recorded: true, consent: decided.value.next.consent ?? null } }
}
