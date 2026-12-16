import { requireMemberContext } from '@/server/auth'
import { memberConsentGet } from '@/server/member-api'

import { ConsentGate } from '../consent-gate'

// Profil › Kişisel verilerim (owner, 2026-12-16: "üye sonradan açmalı veya kapamalı"). The same screen as the
// first-open gate, inline, with her current answers ticked. Each change is a new consent record (the log keeps
// every answer), and `notificationPrefs.campaign` follows the campaign box.
export default async function PortalPersonalDataPage() {
  const { ctx, memberId } = await requireMemberContext()
  const c = await memberConsentGet(ctx, memberId, '')
  return <ConsentGate mode="page" noticeUrl={c.required.notice.url} healthUrl={c.required.health.url} defaults={c.defaults} />
}
