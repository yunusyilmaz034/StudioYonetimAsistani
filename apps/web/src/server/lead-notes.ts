import { adminDb } from './firebase-admin'
import type { LeadFollowUp } from '@/lib/lead-visibility'

// LEAD NOTLARI (owner, 2026-12-23): *"notların hepsi solda menüde bir sayfa açalım, orada tamamı olsun, filtreler de
// olsun … ne not etti, ne dedi resepsiyon; tarih, ne dedi, hatırlatma filtresi; WP ve Instagram ayrı."*
//
// Sohbet belgesindeki `leadFollowUp` yalnızca SON sonucu tutar (pano onu okur). Geçmişin tamamı için her kayıt
// ayrıca buraya, kendi belgesine yazılır: `studios/{sid}/leadNotes/{id}`. 23 Aralık'tan önceki notların yalnızca
// sonuncusu vardı — okuma, o eski "son not"ları sohbetlerden alıp listeye katar (taşıma betiği yok, veri yazılmaz).

export type LeadChannel = 'whatsapp' | 'instagram'

export interface LeadNote extends LeadFollowUp {
  readonly id: string
  readonly convKey: string
  readonly channel: LeadChannel
  readonly name: string
}

const col = (studioId: string) => adminDb().collection(`studios/${studioId}/leadNotes`)

export async function appendLeadNote(studioId: string, n: Omit<LeadNote, 'id'> & { byUid: string }): Promise<void> {
  await col(studioId).add(n)
}

export const convDisplayName = (key: string, c: Record<string, unknown>): string => {
  const instagram = c.channel === 'instagram'
  const phone = String(c.phone || (instagram ? '' : key))
  return String(c.name || (c.handle ? `@${String(c.handle)}` : phone ? phone.slice(-6) : 'Instagram kişisi'))
}

/** [fromMs, toMs) aralığındaki bütün notlar, en yenisi önce. */
export async function listLeadNotes(studioId: string, fromMs: number, toMs: number): Promise<readonly LeadNote[]> {
  const db = adminDb()
  const [logged, convs] = await Promise.all([
    col(studioId).where('at', '>=', fromMs).where('at', '<', toMs).orderBy('at', 'desc').limit(2000).get(),
    db.collection(`studios/${studioId}/conversations`).where('leadFollowUp.at', '>=', fromMs).get(),
  ])
  const notes: LeadNote[] = logged.docs.map((d) => {
    const x = d.data() as Omit<LeadNote, 'id'>
    return { ...x, id: d.id }
  })
  const seen = new Set(notes.map((n) => `${n.convKey}|${n.at}`))
  for (const d of convs.docs) {
    const c = d.data() as Record<string, unknown>
    const f = c.leadFollowUp as LeadFollowUp | undefined
    if (!f || f.at >= toMs || seen.has(`${d.id}|${f.at}`)) continue
    notes.push({
      ...f,
      id: `conv:${d.id}`,
      convKey: d.id,
      channel: c.channel === 'instagram' ? 'instagram' : 'whatsapp',
      name: convDisplayName(d.id, c),
    })
  }
  return notes.sort((a, b) => b.at - a.at)
}
