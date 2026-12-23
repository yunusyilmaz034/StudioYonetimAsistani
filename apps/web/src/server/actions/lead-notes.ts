'use server'

import { z } from 'zod'

import { requireTenantContext } from '../auth'
import { listLeadNotes, type LeadNote } from '../lead-notes'

const DESK = ['owner', 'receptionist', 'platform_admin'] as const

export async function listLeadNotesAction(input: unknown): Promise<readonly LeadNote[]> {
  const p = z.object({ fromMs: z.number().int().nonnegative(), toMs: z.number().int().positive() }).parse(input)
  const ctx = await requireTenantContext(DESK)
  return listLeadNotes(ctx.studioId as string, p.fromMs, Math.min(p.toMs, p.fromMs + 400 * 86_400_000))
}
