'use server'

import { z } from 'zod'

import { requireMemberContext } from '../auth'
import { memberConsentSet } from '../member-api'

// KVKK ONAY — web portalı (owner, 2026-12-16: "portal ekranını yap"). The mobile app's screen, for members
// who use the browser: same texts, same server function, same versions. The member id comes from HER
// session, never from the form.
export async function answerPortalConsentAction(input: unknown) {
  const answer = z.object({ health: z.boolean(), campaign: z.boolean() }).parse(input)
  const { ctx, memberId } = await requireMemberContext()
  return memberConsentSet(ctx, memberId, answer)
}
