import { NextResponse, type NextRequest } from 'next/server'

import { SESSION_COOKIE_NAME } from '@/server/session-config'

// COARSE gate only (v1.5 decision #3): the middleware checks the *presence* of the
// session cookie and nothing more. It never reads the cookie's contents, never
// uses firebase-admin, and never makes an authorization decision — that is always
// requireTenantContext() on the Node server. This exists purely to bounce an
// unauthenticated request to /login without a server round-trip.
// v1.21 — the invite link and the member login are PUBLIC by necessity: the member has no
// account (and therefore no cookie) until she has used them.
// Plus Phase 6 — the PAYTR callback is a server-to-server POST from PAYTR's IPs; it carries no
// session cookie, so the coarse gate would bounce it to /login and the payment would NEVER be
// recorded (the entitlement is granted ONLY on this verified callback). The route itself verifies
// the PAYTR notification hash, so "public" here means "reachable", not "unauthenticated & trusted".
// PF-37 — `/pay/{linkId}` is the shareable payment page: a customer with no account (and no cookie)
// opens it from WhatsApp to pay. Without this it bounced to /login, so the link showed the staff
// sign-in screen to every customer and to WhatsApp's link-preview bot. The page reveals only a label
// and amount (no PII) and the checkout action re-verifies the link is active.
// `/api/member/*` is the mobile app's API. It carries a Firebase ID token in an Authorization header,
// not a `__session` cookie, and each handler verifies that token itself (see `member-api.ts`). "Public"
// here means "reachable without the cookie gate" — the handler, not the middleware, does the auth.
const PUBLIC_PREFIXES = [
  '/login',
  '/design-system',
  '/invite',
  '/portal/login',
  // The member PWA manifest. The browser fetches it on the LOGIN screen — before she has a session —
  // so a guarded manifest means the install prompt never appears at all.
  '/portal/manifest.webmanifest',
  '/pay',
  // Online üyelik satışı — the public sales page. Anyone (web / WhatsApp / Instagram) opens it, no session.
  '/uyelik',
  // The online price list as JSON, read by the marketing site. Same data the sales page renders.
  '/api/public',
  '/api/member',
  '/api/payments/paytr/callback',
  // TAMI'nin dönüş adresi. A member coming back from the hosted payment page carries no session —
  // and unlike PayTR this is the ONLY signal that a payment happened, so a redirect to the staff
  // login here would silently strand paid members with no package.
  '/api/payments/tami/return',
  // v1.33 — the turnstile's own endpoint. A box bolted to a wall has no `__session` cookie and no
  // human to log in as; it carries its own device secret and the handler verifies it (see
  // `deviceHeartbeatAuth`). Without this the door was 307'd to the staff login screen — a redirect
  // it cannot follow and would never report, so the arm would simply stop opening.
  '/api/turnstile',
  // The door SCREEN itself. Same reasoning as its endpoint: the machine has no human session, and a
  // redirect to the staff login is a redirect it cannot follow and would never report.
  '/kapi',
  // Public privacy policy / KVKK notice — the URL the app stores and members link to. No session.
  '/gizlilik',
  // The rest of the legal set. They are linked from the marketing site's footer and from the checkout
  // itself, and a customer reading a contract has by definition not signed in — a redirect to the
  // staff login here would look, to a payment institution auditing the site, like the page not
  // existing at all.
  '/kvkk',
  '/iletisim',
  '/iptal-iade',
  '/mesafeli-satis',
  '/on-bilgilendirme',
  '/acik-riza-saglik',
  // The printed daily check-in sheet (2026-07-27). A member points her camera at the wall and lands
  // here; if the coarse gate bounced her, the page would lose WHICH sheet she scanned and she would
  // arrive at a login screen with no way back to the check-in. The page verifies the signed token
  // and requires a member session itself — "public" is reachability, not trust.
  '/g',
  // FAZ AG (Doc 37) — what AI assistants read: `/agent/{studio}/llms.txt` and the read-only MCP server
  // `/agent/{studio}/mcp`. An assistant has no session; each route checks the studio turned the channel on
  // and exposes only what the public sales page already shows.
  '/agent',
]

function isPublic(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

export function middleware(req: NextRequest): NextResponse {
  const { pathname } = req.nextUrl
  const hasSession = req.cookies.has(SESSION_COOKIE_NAME)

  if (!hasSession && !isPublic(pathname)) {
    const url = req.nextUrl.clone()
    // A member without a session belongs at HER door, not at the staff login she can never pass.
    url.pathname = pathname.startsWith('/portal') ? '/portal/login' : '/login'
    return NextResponse.redirect(url)
  }

  // DEBT-012 — there used to be a second rule here: "cookie present and heading for /login →
  // bounce to /". It was the other half of an infinite redirect. This gate is COARSE by design
  // and cannot tell a live cookie from a dead one, so a cookie that no longer verifies — expired,
  // or minted by an Auth emulator that has since been reset — read as a live session: the
  // middleware bounced /login → /, the server verified the cookie for real, found nothing, and
  // redirected / → /login. The user ended at ERR_TOO_MANY_REDIRECTS with no way back in from
  // inside the product.
  //
  // Nothing is lost by deleting it. `/login` already asks the server whether the session is
  // REAL and redirects a genuinely signed-in visitor itself — which is the same convenience,
  // decided by the one layer that can actually decide it. The stale cookie is inert (every
  // server read rejects it) and is overwritten by the next successful sign-in.
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.).*)'],
}
