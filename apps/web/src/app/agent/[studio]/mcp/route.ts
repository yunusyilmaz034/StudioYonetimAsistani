import { NextResponse, type NextRequest } from 'next/server'

import { agentChannelConfig, agentTools, publicOrigin } from '@/server/agent-channel/data'
import { handleRpc } from '@/server/agent-channel/mcp'
import { allowRate } from '@/server/rate-limit'

// FAZ AG-2 (Doc 37 §4) — the studio's public, read-only MCP server, Streamable HTTP transport.
// Stateless: every POST carries one JSON-RPC message (or a batch) and is answered with plain JSON; there is
// no session id and no SSE stream, so GET is 405 as the transport allows. Off unless the studio enabled it.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CORS: Record<string, string> = {
  // Public data, any origin — browser-based assistants call it directly.
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id',
  'Cache-Control': 'no-store',
}

// Generous: an assistant makes 3–6 calls per conversation. This is a ceiling against a loop, not a quota.
const RATE = { limit: 300, windowMs: 60 * 60 * 1000 }

export async function POST(req: NextRequest, { params }: { params: Promise<{ studio: string }> }): Promise<Response> {
  const { studio } = await params
  const config = await agentChannelConfig(studio)
  if (!config) return NextResponse.json({ error: 'not_found' }, { status: 404, headers: CORS })
  if (!(await allowRate(studio, 'agent_mcp', RATE.limit, RATE.windowMs))) {
    return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Rate limited' } }, { status: 429, headers: CORS })
  }

  const body = (await req.json().catch(() => undefined)) as unknown
  if (body === undefined) {
    return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400, headers: CORS })
  }

  const tools = await agentTools(studio, config, publicOrigin(req))
  const serverName = `retroasistan-${studio}`
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handleRpc(m, tools, serverName)))).filter((r) => r !== null)
    return out.length ? NextResponse.json(out, { headers: CORS }) : new Response(null, { status: 202, headers: CORS })
  }
  const res = await handleRpc(body, tools, serverName)
  return res ? NextResponse.json(res, { headers: CORS }) : new Response(null, { status: 202, headers: CORS })
}

// No server-initiated stream on a stateless server.
export function GET(): Response {
  return new Response('Method Not Allowed', { status: 405, headers: { ...CORS, Allow: 'POST' } })
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: CORS })
}
