import { redirect } from 'next/navigation'

import { requirePageAccess } from '@/server/auth'

import { LeadNotesScreen } from './lead-notes-screen'

// Lead Notları (owner, 2026-12-23) — panodaki "Lead sonucu" kayıtlarının tamamı, filtreli, tek ekranda.
export default async function LeadNotesPage() {
  const ctx = await requirePageAccess('/lead-notes')
  if (!ctx) redirect('/login')
  return <LeadNotesScreen />
}
