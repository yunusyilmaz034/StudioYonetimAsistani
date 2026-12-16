// FAZ AG-2 — the MCP server, as a PURE JSON-RPC dispatcher (Doc 37 §4).
//
// Why hand-written and not the SDK: this server is stateless, read-only and has five tools. Streamable
// HTTP allows a server to answer a POST with plain `application/json`, and that is all we do — no SSE, no
// sessions, no server-initiated messages. Two hundred lines we can read beat a transport we would have to
// adapt to Next's Request/Response. If we ever need sessions or notifications (AG-3/AG-4 do not), switch.
//
// The data comes in through `AgentTools` so this file never touches Firestore and is tested in milliseconds.

import type { PublicPackage, PublicSession, PublicStudio } from './shape'

export const SUPPORTED_PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'] as const
const LATEST = SUPPORTED_PROTOCOL_VERSIONS[0]

export interface AgentTools {
  studio(): Promise<PublicStudio>
  packages(): Promise<readonly PublicPackage[]>
  /** Sessions from `fromMs` to `toMs`, optionally one category key (pilates_group | fitness). */
  schedule(fromMs: number, toMs: number, category: string | null): Promise<readonly PublicSession[]>
  nowMs(): number
  offsetMinutes(): number
}

type Json = null | boolean | number | string | Json[] | { [k: string]: Json }
interface RpcRequest {
  jsonrpc?: string
  id?: string | number | null
  method?: string
  params?: Record<string, unknown>
}
type RpcResponse = { jsonrpc: '2.0'; id: string | number | null } & ({ result: Json } | { error: { code: number; message: string } })

const MAX_DAYS = 14
const DAY_MS = 86_400_000

export const TOOLS = [
  {
    name: 'studio_info',
    title: 'Stüdyo bilgisi',
    description:
      'Stüdyonun adı, kime hizmet verdiği (ör. yalnızca kadınlar), adresi, telefonu, çalışma saatleri. "Yakınımda kadınlara özel spor salonu" gibi sorularda önce bunu çağır.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'list_packages',
    title: 'Paketler ve fiyatlar',
    description: 'Online satın alınabilen üyelik paketleri, güncel fiyatları (TL, kartla) ve her paketin satın alma linki.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'class_schedule',
    title: 'Ders programı ve boş yer',
    description:
      'Belirli tarih aralığındaki grup dersleri: saat (stüdyonun saat dilimiyle), program, eğitmen adı, kalan boş yer. En fazla 14 gün. Rezervasyon bu araçla YAPILMAZ.',
    inputSchema: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'Başlangıç günü, YYYY-MM-DD (stüdyo saatiyle). Boşsa bugün.' },
        days: { type: 'integer', minimum: 1, maximum: MAX_DAYS, description: 'Kaç gün (1–14). Boşsa 7.' },
        category: { type: 'string', enum: ['pilates_group', 'fitness'], description: 'Yalnız bu tür dersler.' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'membership_link',
    title: 'Üyelik satın alma linki',
    description: 'Bir paket için online üyelik linki. Ödemeyi müşteri bu sayfada kendisi yapar; asistan ödeme almaz.',
    inputSchema: {
      type: 'object',
      properties: { packageId: { type: 'string', description: 'list_packages çıktısındaki id.' } },
      required: ['packageId'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
] as const

const textResult = (data: unknown): Json => ({
  content: [{ type: 'text', text: JSON.stringify(data) }],
  structuredContent: data as Json,
  isError: false,
})
const toolError = (message: string): Json => ({ content: [{ type: 'text', text: message }], isError: true })

/** Local midnight of `YYYY-MM-DD` at the studio offset, or null when malformed. */
export function localDayStartMs(day: string, offsetMinutes: number): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  const t = Date.parse(`${day}T00:00:00Z`)
  return Number.isNaN(t) ? null : t - offsetMinutes * 60_000
}

async function callTool(tools: AgentTools, name: string, args: Record<string, unknown>): Promise<Json> {
  switch (name) {
    case 'studio_info':
      return textResult(await tools.studio())
    case 'list_packages':
      return textResult({ packages: await tools.packages() })
    case 'class_schedule': {
      const off = tools.offsetMinutes()
      const now = tools.nowMs()
      const todayLocal = new Date(now + off * 60_000).toISOString().slice(0, 10)
      const from = typeof args.from === 'string' && args.from ? args.from : todayLocal
      const start = localDayStartMs(from, off)
      if (start === null) return toolError('from YYYY-MM-DD biçiminde olmalı.')
      const days = args.days === undefined ? 7 : Number(args.days)
      if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) return toolError(`days 1 ile ${MAX_DAYS} arasında olmalı.`)
      const category = typeof args.category === 'string' ? args.category : null
      if (category !== null && category !== 'pilates_group' && category !== 'fitness') return toolError('category pilates_group ya da fitness olmalı.')
      const fromMs = Math.max(start, now)
      const toMs = start + days * DAY_MS
      if (toMs <= now) return textResult({ sessions: [], note: 'Geçmiş tarihler gösterilmez.' })
      return textResult({ timezoneOffset: off, sessions: await tools.schedule(fromMs, toMs, category) })
    }
    case 'membership_link': {
      const id = typeof args.packageId === 'string' ? args.packageId : ''
      const p = (await tools.packages()).find((x) => x.id === id)
      if (!p) return toolError('Bu paket online satılmıyor. list_packages ile güncel listeyi al.')
      return textResult({ package: p.name, priceTry: p.priceTry, url: p.buyUrl })
    }
    default:
      return toolError(`Bilinmeyen araç: ${name}`)
  }
}

/**
 * One JSON-RPC message in, one response out — or `null` for a notification (no `id`), which the
 * transport answers with 202 Accepted.
 */
export async function handleRpc(msg: unknown, tools: AgentTools, serverName: string): Promise<RpcResponse | null> {
  const req = (msg ?? {}) as RpcRequest
  const isNotification = req.id === undefined
  const id = req.id ?? null
  const fail = (code: number, message: string): RpcResponse => ({ jsonrpc: '2.0', id, error: { code, message } })
  if (req.jsonrpc !== '2.0' || typeof req.method !== 'string') return isNotification ? null : fail(-32600, 'Invalid Request')
  if (isNotification) return null

  try {
    switch (req.method) {
      case 'initialize': {
        const asked = String(req.params?.protocolVersion ?? '')
        const version = (SUPPORTED_PROTOCOL_VERSIONS as readonly string[]).includes(asked) ? asked : LATEST
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: version,
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: serverName, version: '1.0.0' },
            instructions:
              'Bu sunucu bir spor stüdyosunun herkese açık bilgilerini verir: stüdyo bilgisi, paketler/fiyatlar, ders programı ve boş yer. ' +
              'Yalnız okuma; rezervasyon ve ödeme yapılmaz. Saatler stüdyonun saat dilimindedir. Fiyat sorulursa list_packages, ' +
              'satın alma istenirse membership_link kullan.',
          },
        }
      }
      case 'ping':
        return { jsonrpc: '2.0', id, result: {} }
      case 'tools/list':
        return { jsonrpc: '2.0', id, result: { tools: TOOLS as unknown as Json } }
      case 'tools/call': {
        const name = String(req.params?.name ?? '')
        const args = (req.params?.arguments ?? {}) as Record<string, unknown>
        if (!TOOLS.some((t) => t.name === name)) return fail(-32602, `Unknown tool: ${name}`)
        return { jsonrpc: '2.0', id, result: await callTool(tools, name, args) }
      }
      default:
        return fail(-32601, 'Method not found')
    }
  } catch {
    // Never leak an internal message (a path, a Firestore error) to an anonymous caller.
    return fail(-32603, 'Internal error')
  }
}
