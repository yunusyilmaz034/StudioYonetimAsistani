import 'server-only'

import {
  DEFAULT_STUDIO_CONFIG,
  FirestoreSchedulingRepository,
  instant,
  occupiedSeats,
  offsetMinutesAt,
  type StudioId,
  type TenantContext,
} from '@studio/core'

import { getPublicProductsAction } from '../actions/payments'
import { adminDb } from '../firebase-admin'
import type { AgentTools } from './mcp'
import { toPublicPackages, toPublicSessions, toPublicStudio, type AgentChannelConfig, type PublicPackage, type PublicStudio } from './shape'

// FAZ AG — the Firestore side of the agent channel. OFF unless the studio turned it on
// (`settings/agentChannel.enabled === true`): this is a multi-tenant product, and a studio must not find
// itself published to AI assistants because another one asked for it.

const agentCtx = (studioId: string): TenantContext =>
  ({ studioId: studioId as StudioId, branchIds: [], role: 'member', actor: { type: 'system', id: 'sys_agent_channel' as never } }) as TenantContext

// Studio ids are slugs. Anything else is refused before it can reach a Firestore path.
const STUDIO_ID = /^[a-z0-9][a-z0-9_-]{1,40}$/

// One read per studio per minute per instance, at most. Agents poll; the catalogue does not move that fast.
const TTL_MS = 60_000
const cache = new Map<string, { at: number; value: unknown }>()
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as T
  const value = await load()
  cache.set(key, { at: Date.now(), value })
  return value
}

export async function agentChannelConfig(studioId: string): Promise<AgentChannelConfig | null> {
  if (!STUDIO_ID.test(studioId)) return null
  return cached(`cfg:${studioId}`, async () => {
    const d = (await adminDb().doc(`studios/${studioId}/settings/agentChannel`).get()).data()
    if (!d || d.enabled !== true) return null
    return {
      enabled: true,
      summary: String(d.summary ?? '').trim(),
      audience: d.audience === 'women' ? 'women' : null,
      siteUrl: typeof d.siteUrl === 'string' && d.siteUrl.trim() ? d.siteUrl.trim() : null,
    } satisfies AgentChannelConfig
  })
}

async function settingsOf(studioId: string) {
  return cached(`set:${studioId}`, () => new FirestoreSchedulingRepository(adminDb()).getStudioSettings(agentCtx(studioId)))
}

export async function publicStudio(studioId: string, config: AgentChannelConfig): Promise<PublicStudio> {
  const s = await settingsOf(studioId)
  return toPublicStudio({ studioId, config, company: s?.company ?? null, workingHours: s?.workingHours ?? null })
}

export async function publicPackages(studioId: string, baseUrl: string, source = 'ai_agent'): Promise<readonly PublicPackage[]> {
  const res = await cached(`pkg:${studioId}`, () => getPublicProductsAction({ studioId }))
  return res.ok ? toPublicPackages(res.items, baseUrl, studioId, source) : []
}

export async function studioOffsetMinutes(studioId: string, nowMs: number): Promise<number> {
  const s = await settingsOf(studioId)
  return offsetMinutesAt(s?.timeZone ?? DEFAULT_STUDIO_CONFIG.timeZone, instant(nowMs))
}

export async function agentTools(studioId: string, config: AgentChannelConfig, baseUrl: string): Promise<AgentTools> {
  const now = Date.now()
  const offset = await studioOffsetMinutes(studioId, now)
  return {
    studio: () => publicStudio(studioId, config),
    packages: () => publicPackages(studioId, baseUrl),
    nowMs: () => now,
    offsetMinutes: () => offset,
    schedule: async (fromMs, toMs, category) => {
      // Not cached: "how many spots are left" is the one answer that must be live.
      const sessions = await new FirestoreSchedulingRepository(adminDb()).listSessionsForDay(agentCtx(studioId), instant(fromMs), instant(toMs))
      return toPublicSessions(
        sessions.map((s) => ({
          id: s.id as string,
          status: s.status,
          category: s.category,
          serviceName: s.serviceName,
          ...(s.contentLabel ? { contentLabel: s.contentLabel } : {}),
          assignedMemberIds: s.assignedMemberIds as readonly string[],
          startsAt: s.startsAt as number,
          endsAt: s.endsAt as number,
          capacity: s.capacity,
          occupied: occupiedSeats(s),
          trainerName: s.trainerName,
          roomName: s.roomName,
        })),
        { nowMs: now, offsetMinutes: offset, category },
      )
    },
  }
}

/** The public origin this request came in on. Behind Cloud Run the request URL is localhost:8080 (the PAYTR
 *  return route learned this the hard way), so forwarded headers first, then PUBLIC_APP_URL. */
export function publicOrigin(req: Request): string {
  const h = req.headers
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? 'https'
  if (host && !host.startsWith('localhost')) return `${proto}://${host}`
  return (process.env.PUBLIC_APP_URL ?? '').replace(/\/+$/, '') || new URL(req.url).origin
}
