import { z } from 'zod'

import { adminDb } from './firebase-admin'
import { DEFAULT_LEAD_OUTCOMES, type LeadOutcome } from '@/lib/lead-visibility'

// LEAD SONUÇLARI, AYAR (owner, 2026-12-23). Pano penceresindeki "Ne dedi?" listesi ve her sonucun iki bayrağı
// (hatırlatma zorunlu · lead'i kapatır) bu belgede. Belge yoksa varsayılan dört sonuç — stüdyo hiçbir şey
// ayarlamadan bugünkü davranışı görür.

export const leadOutcomesDoc = (studioId: string) => adminDb().doc(`studios/${studioId}/settings/leadOutcomes`)

export const LeadOutcomeSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]{1,40}$/),
  label: z.string().trim().min(1).max(40),
  askReminder: z.boolean(),
  closesLead: z.boolean(),
})

export const LeadOutcomeListSchema = z
  .array(LeadOutcomeSchema)
  .min(1)
  .max(12)
  .refine((l) => new Set(l.map((o) => o.id)).size === l.length, 'duplicate id')

export async function loadLeadOutcomes(studioId: string): Promise<readonly LeadOutcome[]> {
  const snap = await leadOutcomesDoc(studioId).get()
  const parsed = LeadOutcomeListSchema.safeParse(snap.get('outcomes'))
  return parsed.success ? parsed.data : DEFAULT_LEAD_OUTCOMES
}
