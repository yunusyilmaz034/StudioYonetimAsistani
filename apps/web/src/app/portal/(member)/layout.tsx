import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AnalyticsSetup } from '@/components/analytics-setup'
import { MemberInstallHint } from '@/components/member-install-hint'
import { ThemeStyle } from '@/components/theme-style'
import { Toaster } from '@/components/ui/sonner'
import { requireMemberContext } from '@/server/auth'
import { getMemberClaims } from '@/server/auth'
import { memberConsentGet } from '@/server/member-api'
import { loadPortalProfile } from '@/server/portal-query'
import { getStudioTheme } from '@/server/theme'

import { MemberPortalShell } from '../portal-shell'
import { ConsentGate } from './consent-gate'

// The GUARDED half of the portal.
//
// `/portal/login` and `/invite/*` deliberately sit OUTSIDE this route group: if login were
// inside, this layout would redirect it to itself — an infinite loop for the one visitor who by
// definition has no session yet.
//
// And note what is NOT here: the staff `AppShell`. It lives in `(staff)/layout.tsx`, a different
// branch of the tree, so an admin sidebar cannot reach a member's HTML at all.
// Her home-screen icon must open HER portal, not the staff panel the root manifest describes — so
// this subtree points at the member manifest, carrying the studio in `start_url`.
export async function generateMetadata(): Promise<Metadata> {
  const claims = await getMemberClaims()
  return { manifest: `/portal/manifest.webmanifest?s=${encodeURIComponent(claims?.studioId ?? '')}` }
}

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const claims = await getMemberClaims()
  if (!claims) redirect('/portal/login')

  const { ctx, memberId } = await requireMemberContext()
  const profile = await loadPortalProfile(ctx, memberId)
  // The member sees the studio's own branding too (PF-12).
  const theme = await getStudioTheme(ctx.studioId)
  // KVKK onayı — the same rule the mobile app follows (`needsAnswer`). Same-site paths: the legal pages
  // live on this host. A failure to read it must never lock her out, so it degrades to "no gate".
  const consent = await memberConsentGet(ctx, memberId, '').catch(() => null)

  return (
    <MemberPortalShell studioId={claims.studioId} memberName={profile.fullName}>
      <ThemeStyle theme={theme} />
      <Toaster />
      {/* Non-PII analytics context (studio + member role) + the global error sink. No name/phone. */}
      <AnalyticsSetup studioId={ctx.studioId} role="member" />
      {children}
      {consent?.needsAnswer ? (
        <ConsentGate noticeUrl={consent.required.notice.url} healthUrl={consent.required.health.url} defaults={consent.defaults} />
      ) : null}
      {/* Shown on her phone, by the code that can tell which phone it is (see the component). */}
      <MemberInstallHint />
    </MemberPortalShell>
  )
}
