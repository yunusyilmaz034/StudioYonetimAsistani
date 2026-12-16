import { describe, expect, it } from 'vitest'

import { handleRpc, localDayStartMs, type AgentTools } from './mcp'
import { firstName, gymJsonLd, isoAtOffset, llmsTxt, toPublicPackages, toPublicSessions, toPublicStudio, type SessionLike } from './shape'

const OFF = 180 // Europe/Istanbul
const NOW = Date.parse('2026-12-16T10:00:00+03:00')

const session = (over: Partial<SessionLike>): SessionLike => ({
  id: 'ses_1',
  status: 'scheduled',
  category: 'pilates_group',
  serviceName: 'Reformer',
  assignedMemberIds: [],
  startsAt: Date.parse('2026-12-16T19:00:00+03:00'),
  endsAt: Date.parse('2026-12-16T19:45:00+03:00'),
  capacity: 8,
  occupied: 5,
  trainerName: 'Badenur Yılmaz',
  roomName: 'Reformer Salonu',
  ...over,
})

describe('agent channel — what leaves', () => {
  it('trainer by first name only', () => {
    expect(firstName('Badenur Yılmaz')).toBe('Badenur')
    expect(firstName('  ')).toBeNull()
    expect(firstName(null)).toBeNull()
  })

  it('hides reserved slots, PT, past, cancelled and unlabelled categories', () => {
    const out = toPublicSessions(
      [
        session({ id: 'ok' }),
        session({ id: 'reserved', assignedMemberIds: ['mem_x'] }),
        session({ id: 'pt', category: 'private' }),
        session({ id: 'past', startsAt: NOW - 1 }),
        session({ id: 'cancelled', status: 'cancelled' }),
        session({ id: 'unknown', category: 'something_new' }),
      ],
      { nowMs: NOW, offsetMinutes: OFF },
    )
    expect(out.map((s) => s.sessionId)).toEqual(['ok'])
    expect(out[0]).toMatchObject({ trainer: 'Badenur', spotsLeft: 3, full: false, startsAt: '2026-12-16T19:00:00+03:00' })
  })

  it('a full class says full, never a negative count', () => {
    const [s] = toPublicSessions([session({ capacity: 8, occupied: 9 })], { nowMs: NOW, offsetMinutes: OFF })
    expect(s).toMatchObject({ spotsLeft: 0, full: true })
  })

  it('content label rides with the program name; category filter applies', () => {
    const out = toPublicSessions(
      [session({ id: 'a', contentLabel: 'Mat' }), session({ id: 'b', category: 'fitness', serviceName: 'Fit' })],
      { nowMs: NOW, offsetMinutes: OFF, category: 'pilates_group' },
    )
    expect(out).toHaveLength(1)
    expect(out[0]!.program).toBe('Reformer · Mat')
  })

  it('ISO times carry the studio offset', () => {
    expect(isoAtOffset(Date.parse('2026-12-16T16:00:00Z'), 180)).toBe('2026-12-16T19:00:00+03:00')
  })

  it('packages: whole lira + a buy link tagged with the source', () => {
    const [p] = toPublicPackages([{ id: 'prd_1', name: '3 Aylık', description: ' kampanya ', durationDays: 90, totalKurus: 950_000 }], 'https://panel.x.com', 'retro')
    expect(p).toMatchObject({ priceTry: 9500, description: 'kampanya' })
    const u = new URL(p!.buyUrl)
    expect([u.pathname, u.searchParams.get('s'), u.searchParams.get('p'), u.searchParams.get('utm_source')]).toEqual(['/uyelik', 'retro', 'prd_1', 'ai_agent'])
  })

  const studio = toPublicStudio({
    studioId: 'retro',
    config: { enabled: true, summary: 'Kadınlara özel Pilates & Fitness stüdyosu.', audience: 'women', siteUrl: 'https://site.example' },
    company: { displayName: 'Stüdyo X', address: 'Mutlukent', phone: '+905000000000', mapsUrl: null },
    workingHours: { 0: null, 1: { open: '09:00', close: '22:00' }, 2: null, 3: null, 4: null, 5: null, 6: null },
  })

  it('studio: women-only flag, Monday-first hours, closed days named', () => {
    expect(studio.womenOnly).toBe(true)
    expect(Object.entries(studio.hours)[0]).toEqual(['Pazartesi', '09:00–22:00'])
    expect(studio.hours.Pazar).toBe('kapalı')
    expect(studio.website).toBe('https://site.example')
  })

  it('llms.txt and JSON-LD say women-only and carry catalogue prices', () => {
    const pk = toPublicPackages([{ id: 'prd_1', name: '3 Aylık', durationDays: 90, totalKurus: 950_000 }], 'https://panel.x.com', 'retro')
    const txt = llmsTxt(studio, pk, { mcp: 'https://panel.x.com/agent/retro/mcp', buy: 'https://panel.x.com/uyelik?s=retro' })
    expect(txt.startsWith('# Stüdyo X')).toBe(true)
    expect(txt).toContain('women-only')
    expect(txt).toContain('9.500 TL')
    const ld = gymJsonLd(studio, pk, 'https://panel.x.com/uyelik?s=retro')
    expect(ld).toMatchObject({ '@type': 'ExerciseGym', audience: { suggestedGender: 'female' } })
    expect((ld.makesOffer as { price: number }[])[0]!.price).toBe(9500)
    expect((ld.openingHoursSpecification as unknown[]).length).toBe(1)
  })
})

describe('agent channel — MCP dispatcher', () => {
  let lastScheduleCall: [number, number, string | null] | null = null
  const tools: AgentTools = {
    studio: async () => studioFixture,
    packages: async () => toPublicPackages([{ id: 'prd_1', name: '3 Aylık', durationDays: 90, totalKurus: 950_000 }], 'https://panel.x.com', 'retro'),
    schedule: async (from, to, cat) => {
      lastScheduleCall = [from, to, cat]
      return []
    },
    nowMs: () => NOW,
    offsetMinutes: () => OFF,
  }
  const studioFixture = toPublicStudio({ studioId: 'retro', config: { enabled: true, summary: 's', audience: null, siteUrl: null }, company: null, workingHours: null })
  const call = (method: string, params?: Record<string, unknown>): Promise<unknown> =>
    handleRpc({ jsonrpc: '2.0', id: 1, method, ...(params ? { params } : {}) }, tools, 'test')

  it('initialize echoes a supported version, falls back to the latest otherwise', async () => {
    const a = (await call('initialize', { protocolVersion: '2025-06-18' })) as { result: { protocolVersion: string; capabilities: unknown } }
    expect(a.result.protocolVersion).toBe('2025-06-18')
    expect(a.result.capabilities).toEqual({ tools: { listChanged: false } })
    const b = (await call('initialize', { protocolVersion: '1999-01-01' })) as { result: { protocolVersion: string } }
    expect(b.result.protocolVersion).toBe('2025-11-25')
  })

  it('a notification gets no response', async () => {
    expect(await handleRpc({ jsonrpc: '2.0', method: 'notifications/initialized' }, tools, 't')).toBeNull()
  })

  it('lists exactly the four read-only tools', async () => {
    const r = (await call('tools/list')) as { result: { tools: { name: string; annotations: { readOnlyHint: boolean } }[] } }
    expect(r.result.tools.map((t) => t.name)).toEqual(['studio_info', 'list_packages', 'class_schedule', 'membership_link'])
    expect(r.result.tools.every((t) => t.annotations.readOnlyHint)).toBe(true)
  })

  it('class_schedule: defaults to today+7 from now; refuses bad input as a tool error', async () => {
    await call('tools/call', { name: 'class_schedule', arguments: {} })
    expect(lastScheduleCall).toEqual([NOW, Date.parse('2026-12-23T00:00:00+03:00'), null])
    const bad = (await call('tools/call', { name: 'class_schedule', arguments: { days: 30 } })) as { result: { isError: boolean } }
    expect(bad.result.isError).toBe(true)
    const badDay = (await call('tools/call', { name: 'class_schedule', arguments: { from: '16.12.2026' } })) as { result: { isError: boolean } }
    expect(badDay.result.isError).toBe(true)
  })

  it('class_schedule: a past range returns nothing without querying', async () => {
    lastScheduleCall = null
    await call('tools/call', { name: 'class_schedule', arguments: { from: '2026-12-01', days: 2 } })
    expect(lastScheduleCall).toBeNull()
  })

  it('membership_link: known package → url; unknown → tool error', async () => {
    const ok = (await call('tools/call', { name: 'membership_link', arguments: { packageId: 'prd_1' } })) as { result: { structuredContent: { url: string } } }
    expect(ok.result.structuredContent.url).toContain('/uyelik?s=retro&p=prd_1')
    const no = (await call('tools/call', { name: 'membership_link', arguments: { packageId: 'nope' } })) as { result: { isError: boolean } }
    expect(no.result.isError).toBe(true)
  })

  it('unknown method / tool / malformed request', async () => {
    expect(await call('resources/list')).toMatchObject({ error: { code: -32601 } })
    expect(await call('tools/call', { name: 'book_class' })).toMatchObject({ error: { code: -32602 } })
    expect(await handleRpc({ id: 1, method: 'ping' }, tools, 't')).toMatchObject({ error: { code: -32600 } })
  })

  it('an internal failure never leaks its message', async () => {
    const broken: AgentTools = { ...tools, studio: async () => { throw new Error('/studios/retro secret path') } }
    const r = await handleRpc({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'studio_info' } }, broken, 't')
    expect(r).toEqual({ jsonrpc: '2.0', id: 9, error: { code: -32603, message: 'Internal error' } })
  })

  it('localDayStartMs', () => {
    expect(localDayStartMs('2026-12-16', 180)).toBe(Date.parse('2026-12-16T00:00:00+03:00'))
    expect(localDayStartMs('x', 180)).toBeNull()
  })
})
