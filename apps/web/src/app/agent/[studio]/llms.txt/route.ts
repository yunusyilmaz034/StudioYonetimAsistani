import { type NextRequest } from 'next/server'

import { agentChannelConfig, publicOrigin, publicPackages, publicStudio } from '@/server/agent-channel/data'
import { llmsTxt } from '@/server/agent-channel/shape'

// FAZ AG-1 (Doc 37 §3) — the plain-text page an AI assistant reads first. Generated from the catalogue
// and the studio settings on every (cached) request, so a price edited in the panel is here within minutes.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest, { params }: { params: Promise<{ studio: string }> }): Promise<Response> {
  const { studio } = await params
  const config = await agentChannelConfig(studio)
  if (!config) return new Response('Not found', { status: 404 })

  const origin = publicOrigin(req)
  const [info, packages] = await Promise.all([publicStudio(studio, config), publicPackages(studio, origin, 'llms_txt')])
  const body = llmsTxt(info, packages, {
    mcp: `${origin}/agent/${studio}/mcp`,
    buy: `${origin}/uyelik?s=${encodeURIComponent(studio)}&utm_source=llms_txt`,
  })
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  })
}
