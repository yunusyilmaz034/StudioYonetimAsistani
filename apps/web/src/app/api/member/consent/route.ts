import { type NextRequest } from 'next/server'

import { z } from 'zod'

import { memberConsentGet, memberConsentSet, withMember } from '@/server/member-api'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// KVKK onay ekranı (owner, 2026-12-10). GET — which texts she must answer, and what she last said.
// POST — her answer: the notice is acknowledged by sending at all; each açık rıza is its own boolean.
// The legal links must be the PUBLIC address: behind Cloud Run `nextUrl.origin` is localhost:8080 (the
// PAYTR return route learned this the hard way). Forwarded headers first, PUBLIC_APP_URL as fallback.
function publicOrigin(req: NextRequest): string {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  const proto = req.headers.get('x-forwarded-proto') ?? 'https'
  if (host && !host.startsWith('localhost')) return `${proto}://${host}`
  return (process.env.PUBLIC_APP_URL ?? '').replace(/\/+$/, '') || req.nextUrl.origin
}

export async function GET(req: NextRequest) {
  return withMember(req, (ctx, memberId) => memberConsentGet(ctx, memberId, publicOrigin(req)))
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as unknown
  const answer = z.object({ health: z.boolean(), campaign: z.boolean() }).parse(body)
  return withMember(req, (ctx, memberId) => memberConsentSet(ctx, memberId, answer))
}
