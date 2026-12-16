// FAZ AG — Agent Channel (Doc 37). PURE shaping of what an AI assistant may read about a studio.
//
// Everything here is already public — the sales page, the marketing site and the WhatsApp assistant say the
// same things. The rule this file exists to hold: NOTHING member-scoped leaves through this channel. No
// names of members, no reserved PT slots (a reserved slot names its member by existing), no counts that
// describe a person. Trainers appear by FIRST NAME only. Prices come from the catalogue (AD-41) — never a
// literal here.

export interface AgentChannelConfig {
  readonly enabled: boolean
  /** One line the studio writes about itself ("Kadınlara özel Pilates & Fitness stüdyosu"). Data, not code. */
  readonly summary: string
  /** `women` ⇒ the studio is women-only; said explicitly because it is the question people ask. */
  readonly audience: 'women' | null
  /** The studio's own marketing site, if it has one. */
  readonly siteUrl: string | null
}

export interface PublicStudio {
  readonly studioId: string
  readonly name: string
  readonly summary: string
  readonly womenOnly: boolean
  readonly address: string | null
  readonly phone: string | null
  readonly website: string | null
  readonly mapsUrl: string | null
  /** Turkish day name → "09:00–22:00" or "kapalı". */
  readonly hours: Readonly<Record<string, string>>
}

export interface PublicPackage {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly priceTry: number
  readonly durationDays: number
  readonly buyUrl: string
}

export interface PublicSession {
  readonly sessionId: string
  readonly program: string
  readonly category: string
  /** ISO 8601 with the studio's offset, e.g. 2026-12-17T19:00:00+03:00 — an agent must not guess the zone. */
  readonly startsAt: string
  readonly endsAt: string
  readonly trainer: string | null
  readonly room: string | null
  readonly spotsLeft: number
  readonly full: boolean
}

// The category names the member app uses. A category with no label here is NOT exposed (fail closed):
// a new category must be named before an agent can read it.
export const CATEGORY_TR: Readonly<Record<string, string>> = {
  pilates_group: 'Reformer Pilates (grup)',
  fitness: 'Fitness',
}

const DAYS_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'] as const

export function firstName(full: string | null | undefined): string | null {
  const f = (full ?? '').trim().split(/\s+/)[0]
  return f ? f : null
}

export function toPublicStudio(args: {
  studioId: string
  config: AgentChannelConfig
  company: { displayName?: string; legalName?: string; address?: string; phone?: string; website?: string | null; mapsUrl?: string | null } | null
  workingHours: Readonly<Record<number, { open: string; close: string } | null>> | null
}): PublicStudio {
  const c = args.company
  const hours: Record<string, string> = {}
  if (args.workingHours) {
    // Monday first — how people read a week here.
    for (const d of [1, 2, 3, 4, 5, 6, 0]) {
      const h = args.workingHours[d]
      hours[DAYS_TR[d]!] = h ? `${h.open}–${h.close}` : 'kapalı'
    }
  }
  return {
    studioId: args.studioId,
    name: c?.displayName?.trim() || c?.legalName?.trim() || 'Stüdyo',
    summary: args.config.summary,
    womenOnly: args.config.audience === 'women',
    address: c?.address?.trim() || null,
    phone: c?.phone?.trim() || null,
    website: args.config.siteUrl ?? (c?.website?.trim() || null),
    mapsUrl: c?.mapsUrl?.trim() || null,
    hours,
  }
}

export function buyUrl(baseUrl: string, studioId: string, productId: string, source: string): string {
  const u = new URL('/uyelik', baseUrl)
  u.searchParams.set('s', studioId)
  u.searchParams.set('p', productId)
  u.searchParams.set('utm_source', source)
  return u.toString()
}

export function toPublicPackages(
  items: readonly { id: string; name: string; description?: string | null; durationDays: number; totalKurus: number }[],
  baseUrl: string,
  studioId: string,
  source = 'ai_agent',
): PublicPackage[] {
  return items.map((i) => ({
    id: i.id,
    name: i.name,
    description: (i.description ?? '').trim(),
    // Whole lira for an agent; the sales page shows the exact figure and is what is charged.
    priceTry: Math.round(i.totalKurus / 100),
    durationDays: i.durationDays,
    buyUrl: buyUrl(baseUrl, studioId, i.id, source),
  }))
}

/** `ms` as local wall-clock ISO with an explicit offset. */
export function isoAtOffset(ms: number, offsetMinutes: number): string {
  const local = new Date(ms + offsetMinutes * 60_000).toISOString().slice(0, 19)
  const sign = offsetMinutes >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMinutes)
  return `${local}${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`
}

export interface SessionLike {
  readonly id: string
  readonly status: string
  readonly category: string
  readonly serviceName: string
  readonly contentLabel?: string
  readonly assignedMemberIds: readonly string[]
  readonly startsAt: number
  readonly endsAt: number
  readonly capacity: number
  readonly occupied: number
  readonly trainerName: string | null
  readonly roomName: string | null
}

export function toPublicSessions(
  sessions: readonly SessionLike[],
  opts: { nowMs: number; offsetMinutes: number; category?: string | null },
): PublicSession[] {
  return sessions
    .filter((s) => s.status === 'scheduled' && s.startsAt > opts.nowMs)
    // Reserved slots name their members by existing. Private (PT) sessions are not group classes at all.
    .filter((s) => s.assignedMemberIds.length === 0 && s.category !== 'private')
    .filter((s) => CATEGORY_TR[s.category] !== undefined)
    .filter((s) => !opts.category || s.category === opts.category)
    .sort((a, b) => a.startsAt - b.startsAt)
    .map((s) => {
      const left = Math.max(0, s.capacity - s.occupied)
      return {
        sessionId: s.id,
        program: s.contentLabel?.trim() ? `${s.serviceName} · ${s.contentLabel.trim()}` : s.serviceName,
        category: CATEGORY_TR[s.category]!,
        startsAt: isoAtOffset(s.startsAt, opts.offsetMinutes),
        endsAt: isoAtOffset(s.endsAt, opts.offsetMinutes),
        trainer: firstName(s.trainerName),
        room: s.roomName,
        spotsLeft: left,
        full: left === 0,
      }
    })
}

const tl = (n: number) => `${n.toLocaleString('tr-TR')} TL`

/** `/llms.txt` — the plain-text page an assistant reads first (llmstxt.org shape: H1, quote, sections). */
export function llmsTxt(studio: PublicStudio, packages: readonly PublicPackage[], links: { mcp: string; buy: string }): string {
  const lines: string[] = []
  lines.push(`# ${studio.name}`, '')
  lines.push(`> ${studio.summary}${studio.womenOnly ? ' Yalnızca kadınlara hizmet verir (women-only).' : ''}`, '')
  lines.push('## İletişim')
  if (studio.address) lines.push(`- Adres: ${studio.address}`)
  if (studio.phone) lines.push(`- Telefon / WhatsApp: ${studio.phone}`)
  if (studio.website) lines.push(`- Web: ${studio.website}`)
  if (studio.mapsUrl) lines.push(`- Yol tarifi: ${studio.mapsUrl}`)
  lines.push('')
  if (Object.keys(studio.hours).length) {
    lines.push('## Çalışma saatleri')
    for (const [d, h] of Object.entries(studio.hours)) lines.push(`- ${d}: ${h}`)
    lines.push('')
  }
  if (packages.length) {
    lines.push('## Online satın alınabilen paketler (güncel fiyat)')
    for (const p of packages) lines.push(`- [${p.name}](${p.buyUrl}): ${tl(p.priceTry)}${p.description ? ` — ${p.description}` : ''}`)
    lines.push('')
  }
  lines.push('## Asistanlar için')
  lines.push(`- Canlı ders programı, boş yer ve fiyatlar: MCP sunucusu ${links.mcp} (Streamable HTTP, giriş gerektirmez, yalnız okuma)`)
  lines.push(`- Online üyelik: ${links.buy}`)
  lines.push('- Rezervasyon şu an üye uygulamasından ya da WhatsApp ile yapılır.')
  lines.push('')
  return lines.join('\n')
}

/** schema.org JSON-LD for the sales page — what search engines and assistants read without rendering. */
export function gymJsonLd(studio: PublicStudio, packages: readonly PublicPackage[], pageUrl: string): Record<string, unknown> {
  const DAY_EN: Record<string, string> = {
    Pazartesi: 'Monday', Salı: 'Tuesday', Çarşamba: 'Wednesday', Perşembe: 'Thursday', Cuma: 'Friday', Cumartesi: 'Saturday', Pazar: 'Sunday',
  }
  const opening = Object.entries(studio.hours)
    .filter(([, h]) => h !== 'kapalı')
    .map(([d, h]) => {
      const [opens, closes] = h.split('–')
      return { '@type': 'OpeningHoursSpecification', dayOfWeek: DAY_EN[d], opens, closes }
    })
  return {
    '@context': 'https://schema.org',
    '@type': 'ExerciseGym',
    // Same entity as the marketing site's own JSON-LD (`<site>/#studio`), so the two pages are read as one place.
    ...(studio.website ? { '@id': `${studio.website.replace(/\/$/, '')}/#studio` } : {}),
    name: studio.name,
    description: studio.summary,
    url: studio.website ?? pageUrl,
    ...(studio.phone ? { telephone: studio.phone } : {}),
    ...(studio.address ? { address: studio.address } : {}),
    ...(studio.mapsUrl ? { hasMap: studio.mapsUrl } : {}),
    ...(studio.womenOnly ? { audience: { '@type': 'PeopleAudience', suggestedGender: 'female' } } : {}),
    ...(opening.length ? { openingHoursSpecification: opening } : {}),
    makesOffer: packages.map((p) => ({
      '@type': 'Offer',
      name: p.name,
      price: p.priceTry,
      priceCurrency: 'TRY',
      url: p.buyUrl,
      availability: 'https://schema.org/InStock',
    })),
  }
}
