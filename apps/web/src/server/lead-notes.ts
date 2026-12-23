import { adminDb } from './firebase-admin'
import type { LeadFollowUp } from '@/lib/lead-visibility'

// LEAD NOTLARI (owner, 2026-12-23): *"notların hepsi solda menüde bir sayfa açalım, orada tamamı olsun, filtreler de
// olsun … ne not etti, ne dedi resepsiyon; tarih, ne dedi, hatırlatma filtresi; WP ve Instagram ayrı."*
//
// Sohbet belgesindeki `leadFollowUp` yalnızca SON sonucu tutar (pano onu okur). Geçmişin tamamı için her kayıt
// ayrıca buraya, kendi belgesine yazılır: `studios/{sid}/leadNotes/{id}`. 23 Aralık'tan önceki notların yalnızca
// sonuncusu vardı — okuma, o eski "son not"ları sohbetlerden alıp listeye katar (taşıma betiği yok, veri yazılmaz).
//
// Daha eskisi GÜNLÜK TİK belgelerinde (`checklistDone/{gün}.items['wa:…' | 'ig:…'].note`): 17 Aralık'tan önce lead
// notu yalnızca tikle yazılıyordu ve anasayfa satırın altındaki "↩ 16 Aralık: Arandı, görüşüldü"yü oradan okuyor.
// Onlar da katılır; aynı kişiye bir dakika içinde yazılmış ikinci kayıt (yeni pencere hem sohbete hem tike yazdı) atlanır.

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
  // Günlük tik belgeleri: aralıktaki her gün bir belge (en fazla 400 okuma, aralık action'da sınırlı).
  const days: string[] = []
  for (let t = fromMs; t < toMs && days.length < 400; t += 86_400_000) days.push(istanbulDay(t))
  const last = istanbulDay(toMs - 1)
  if (!days.includes(last)) days.push(last)
  const ticks = await db.getAll(...days.map((d) => db.doc(`studios/${studioId}/checklistDone/${d}`)))
  const fromTicks: { itemId: string; at: number; note: string; byName: string }[] = []
  for (const t of ticks) {
    const items = (t.data()?.items ?? {}) as Record<string, { at?: number; note?: string; byName?: string } | undefined>
    for (const [itemId, v] of Object.entries(items)) {
      const note = String(v?.note ?? '').trim()
      const at = Number(v?.at ?? 0)
      if (!/^(wa|ig):/.test(itemId) || !note || at < fromMs || at >= toMs) continue
      fromTicks.push({ itemId, at, note, byName: String(v?.byName ?? '') })
    }
  }
  const near = (key: string, at: number) => notes.some((n) => n.convKey === key && Math.abs(n.at - at) < 60_000)
  const keys = [...new Set(fromTicks.map((x) => x.itemId.slice(3)))]
  const convSnaps = keys.length ? await db.getAll(...keys.map((k) => db.doc(`studios/${studioId}/conversations/${k}`))) : []
  const convOf = new Map(convSnaps.map((c) => [c.id, (c.data() ?? {}) as Record<string, unknown>]))
  for (const x of fromTicks) {
    const key = x.itemId.slice(3)
    if (near(key, x.at)) continue
    const c = convOf.get(key) ?? {}
    notes.push({
      id: `tick:${x.itemId}:${x.at}`,
      convKey: key,
      channel: x.itemId.startsWith('ig:') ? 'instagram' : 'whatsapp',
      name: convDisplayName(key, c),
      status: null,
      label: '',
      note: x.note,
      at: x.at,
      byName: x.byName,
    })
  }
  return notes.sort((a, b) => b.at - a.at)
}

const istanbulDay = (ms: number) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
