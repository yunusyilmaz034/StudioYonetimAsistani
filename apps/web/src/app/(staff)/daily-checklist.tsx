'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, SparklesIcon } from 'lucide-react'

import { Section } from '@/components/ui/section'
import type { InsightSeverity } from '@studio/core'
import type { AdvisorItem } from '@/server/advisor-query'
import type { DailyChecklist as AiBriefing } from '@/server/ai/anthropic'
import {
  getChecklistDoneAction,
  getLeadOutcomesAction,
  recordLeadCallAction,
  setChecklistDoneAction,
  setFollowUpAction,
} from '@/server/actions/checklist'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { REMINDER_OPTIONS, type LeadOutcome, type ReminderOption } from '@/lib/lead-visibility'
import { isStaleDeployment, STALE_DEPLOYMENT_MESSAGE } from '@/lib/stale-deployment'

interface Row {
  id: string
  kind: string
  headline: string
  note: string
  severity: InsightSeverity
  href: string
  /** Grubun altına bir kez yazılan özet — satırın değil, grubun. */
  groupNote?: string
  /** Takip notu (owner, 2026-09-18): "22'sinde ödeyecek", "iptal edecek". Borç kapanana kadar durur. */
  followUp?: { note: string; byName: string; dueAt: number | null; kind: string }
  /** Soğumasını doldurup geri dönen satırın hafızası: en son kapatılırken yazılan not (2026-09-28). */
  lastNote?: { text: string; byName: string; at: number }
}

const ring = (s: InsightSeverity) =>
  s === 'urgent'
    ? 'border-danger/30 bg-danger/5 hover:bg-danger/10'
    : s === 'attention'
      ? 'border-warning/25 bg-warning/5 hover:bg-warning/10'
      : 'border-border bg-card hover:bg-muted/40'

// When several tasks are the SAME kind (five empty sessions, three overdue balances) they collapse into
// one titled line — "5 boş seans · doldur & pazarlama" — that expands on press. The desk sees one
// decision, not a wall of near-identical rows. A kind with a single task stays a plain row.
const GROUP_TITLE: Record<string, (n: number) => string> = {
  empty_session: (n) => `${n} boş seans · doldur & pazarlama`,
  outstanding_balance: (n) => `${n} açık bakiye · tahsilat`,
  expiring_soon: (n) => `${n} paket doluyor · yenileme`,
  fitness_expiring: (n) => `${n} fitness üyeliği bitiyor · yenileme`,
  expiring_with_credits: (n) => `${n} üyenin hakkı yanmak üzere · derse çağırın`,
  low_credit: (n) => `${n} üyenin ders hakkı azaldı`,
  dormant_member: (n) => `${n} üye uzaklaşıyor · bir arayın`,
  hot_lead: (n) => `${n} WhatsApp lead'i · dönüş yapın`,
  // Instagram lead'leri ayrı başlık (owner, 2026-12-23: *"wp ile instagram ayrı lead olarak ayrı başlıklardan"*).
  hot_lead_ig: (n) => `${n} Instagram lead'i · dönüş yapın`,
  awaiting_us: (n) => `${n} kişi bizden dönüş bekliyor · söz verildi`,
  ig_complaint: (n) => `${n} olumsuz Instagram yorumu · cevap bekliyor`,
  ig_comment: (n) => `${n} Instagram yorumu cevap bekliyor`,
  online_payment: (n) => `${n} sanal POS tahsilatı · bugün karttan geldi`,
}
/** Grup anahtarı: tür, ama lead'ler kanala göre ikiye ayrılır. Satırın `kind`'ı değişmez (tik, soğuma ona bakar). */
const groupKeyOf = (r: Row) => (r.kind === 'hot_lead' && r.id.startsWith('ig:') ? 'hot_lead_ig' : r.kind)
const groupTitle = (kind: string, n: number) => (GROUP_TITLE[kind] ?? ((x: number) => `${x} iş`))(n)
const SEV_RANK: Record<InsightSeverity, number> = { urgent: 3, attention: 2, info: 1 }
const maxSeverity = (rows: readonly Row[]): InsightSeverity =>
  rows.reduce<InsightSeverity>((m, r) => (SEV_RANK[r.severity] > SEV_RANK[m] ? r.severity : m), 'info')

// "Bugün İlgilenmen Gerekenler" — the dashboard's focal point. It renders the deterministic advisor list
// immediately (so it never blocks) and, once the AI narrator answers, swaps in the warmer, re-prioritised
// version with a one-line briefing. Each item is a checkable task the desk can tick off for the day.
export function DailyChecklist({ items, snoozedCount = 0 }: { items: readonly AdvisorItem[]; snoozedCount?: number }) {
  const [intro, setIntro] = useState<string | null>(null)
  const [ai, setAi] = useState(false)
  const [rows, setRows] = useState<Row[]>(() =>
    items.map((it) => ({
      id: it.id,
      kind: it.kind,
      headline: it.title,
      note: it.detail,
      severity: it.severity,
      href: it.href,
      ...(it.groupNote ? { groupNote: it.groupNote } : {}),
      ...(it.followUp ? { followUp: it.followUp } : {}),
      ...(it.lastNote ? { lastNote: it.lastNote } : {}),
    })),
  )
  // itemId → who closed it. Server-held (owner, 2026-08-05): the desk ticks and everyone sees it,
  // including the owner on his phone. It used to be `localStorage`, which made it a private note on
  // one machine.
  const [done, setDone] = useState<Map<string, string>>(new Map())
  // itemId → tikle bırakılan kısa not ("Arandı, açmadı"). Bugünün ekranı için; kalıcı kayıt lead'in
  // `Interaction` geçmişinde (owner, 2026-09-04).
  const [notes, setNotes] = useState<Map<string, string>>(new Map())
  // Hangi lead satırı için arama sonucu soruluyor.
  const [calling, setCalling] = useState<Row | null>(null)
  // Hangi borç satırı için takip notu soruluyor (owner, 2026-09-18).
  const [followingUp, setFollowingUp] = useState<Row | null>(null)
  // Takip notu kaydedilince liste sunucudan yeniden okunur: notu yazan satır, söz verilen güne kadar
  // listeden düşer. İstemcide tahmin etmek yerine sunucuya sormak — kuralın tek yeri orası.
  const router = useRouter()
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set())

  const dayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })

  useEffect(() => {
    void getChecklistDoneAction(dayKey)
      .then((rows) => {
        setDone(new Map(rows.map((r) => [r.itemId, r.byName])))
        setNotes(new Map(rows.flatMap((r) => (r.note ? [[r.itemId, r.note] as const] : []))))
      })
      .catch(() => {
        /* the list still works; it just shows nothing ticked */
      })
  }, [dayKey])

  useEffect(() => {
    if (items.length === 0) return
    let alive = true
    // A plain fetch, not a Server Action: Server Actions run one at a time, and the AI must never make a
    // check-in or a saved note wait behind it (owner, 2026-11-04 — "sistem yavaş").
    void fetch('/api/checklist/narrate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items }) })
      .then((r) => (r.ok ? (r.json() as Promise<AiBriefing | null>) : null))
      .then((res) => {
        if (!alive || !res) return
        setIntro(res.intro)
        setAi(res.aiGenerated)
        // The AI narration is cached per time-slot, so reconcile it with the FRESH deterministic items:
        // keep the AI's order/phrasing for items that still exist, drop ones resolved since generation,
        // and append any new items (deterministically phrased) so the list is never stale within a slot.
        const currentIds = new Set(items.map((i) => i.id))
        const kindOf = new Map(items.map((i) => [i.id, i.kind]))
        // The AI rephrases the row but knows nothing about what was said on the phone last week —
        // that note is ours, so it is re-attached by id rather than travelling through the model.
        const lastNoteOf = new Map(items.flatMap((i) => (i.lastNote ? [[i.id, i.lastNote] as const] : [])))
        const aiRows = res.items
          .filter((it) => currentIds.has(it.id))
          .map((it) => {
            const ln = lastNoteOf.get(it.id)
            return { id: it.id, kind: kindOf.get(it.id) ?? 'info', headline: it.headline, note: it.note, severity: it.severity, href: it.href, ...(ln ? { lastNote: ln } : {}) }
          })
        const aiIds = new Set(res.items.map((it) => it.id))
        const newRows = items
          .filter((it) => !aiIds.has(it.id))
          .map((it) => ({ id: it.id, kind: it.kind, headline: it.title, note: it.detail, severity: it.severity, href: it.href, ...(it.lastNote ? { lastNote: it.lastNote } : {}) }))
        setRows([...aiRows, ...newRows])
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [items])

  function markDone(ids: readonly string[], undo = false) {
    // Optimistic: the tick lands under her finger and the server catches up. A checklist mark is the
    // cheapest thing in the product to be wrong about for half a second.
    const willUndo = undo || ids.every((id) => done.has(id))
    setDone((prev) => {
      const next = new Map(prev)
      for (const id of ids) {
        if (willUndo) next.delete(id)
        else next.set(id, '…')
      }
      return next
    })
    // `kind` rides along because the server decides from it whether the tick lasts the day or the
    // week — a call made to a drifting member is not work again tomorrow (owner, 2026-09-03).
    const kindOf = new Map(rows.map((r) => [r.id, r.kind]))
    // Başlık da gider: Notlar raporu "hangi iş" sütununu buradan yazar, çünkü satır yarın yeniden
    // kurulamaz (owner, 2026-09-22).
    const titleOf = new Map(rows.map((r) => [r.id, r.headline]))
    void setChecklistDoneAction({
      dayKey,
      items: ids.map((id) => {
        const baslik = titleOf.get(id)
        return { id, kind: kindOf.get(id) ?? 'info', ...(baslik ? { title: baslik } : {}) }
      }),
      done: !willUndo,
    })
      .then((rows) => {
        setDone(new Map(rows.map((r) => [r.itemId, r.byName])))
        setNotes(new Map(rows.flatMap((r) => (r.note ? [[r.itemId, r.note] as const] : []))))
      })
      .catch(() => {
        toast.error('İşaret kaydedilemedi.')
      })
  }
  // LEAD SATIRINDA TİK, ÖNCE "NE OLDU" DİYE SORAR (owner, 2026-09-04). Geri alma sormaz: tiki
  // kaldırmak bir arama değildir.
  const toggle = (id: string) => {
    const row = rows.find((r) => r.id === id)
    if (row?.kind === 'hot_lead' && !done.has(id)) {
      setCalling(row)
      return
    }
    // BORÇ SATIRINDA TİK, ÖNCE "NE DEDİ" DİYE SORAR (owner, 2026-09-18). Tahsilat tek dokunuşla
    // "tamam" olmuyor: para ya alındı, ya bir güne sözlendi, ya da kişi ayrılmak istiyor. Üçü ayrı iş.
    if (row?.kind === 'outstanding_balance' && !done.has(id)) {
      setFollowingUp(row)
      return
    }
    markDone([id])
  }
  const toggleGroup = (kind: string) =>
    setOpenGroups((prev) => {
      const next = new Set(prev)
      if (next.has(kind)) next.delete(kind)
      else next.add(kind)
      return next
    })

  // A TICKED TASK STAYS ON THE LIST (owner, 2026-08-05).
  //
  // It used to vanish the moment it was checked, which made the list unreadable as work: reception
  // ticked two things and they were simply gone, so she could not tell what she had closed from what
  // had never been there. *"Resepsiyon to-do list gibi yaptım desin, tiklesin, gün sonunda görsün ne
  // kadar iş kapatmış."* A tick means "I did this", not "this never existed".
  //
  // It still resets overnight, and that was already true: `done` is keyed by the studio's date, so a
  // new day starts with an empty set and the day's work is not carried into it.
  const doneCount = rows.filter((r) => done.has(r.id)).length
  const allDone = rows.length > 0 && doneCount === rows.length

  // Group by kind, preserving the (AI-)ranked order of first appearance. Done rows keep their PLACE —
  // sinking them to the bottom would move the list under her hand while she is working down it.
  const order: string[] = []
  const groups = new Map<string, Row[]>()
  for (const r of rows) {
    const k = groupKeyOf(r)
    const g = groups.get(k)
    if (g) g.push(r)
    else {
      groups.set(k, [r])
      order.push(k)
    }
  }

  return (
    <Section title="Bugün İlgilenmen Gerekenler">
      {ai ? (
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <SparklesIcon className="size-3.5 text-primary" />
          AI asistan
        </div>
      ) : null}

      {intro ? <p className="mb-3 text-sm text-foreground">{intro}</p> : null}

      {rows.length === 0 ? (
        <p className="rounded-xl border border-border bg-card px-3 py-3 text-sm text-muted-foreground">
          Bugün acil bir şey yok — her şey yolunda. 🎉
        </p>
      ) : (
        <ul className="space-y-1.5">
          {order.map((kind) => {
            const children = groups.get(kind) ?? []
            // A single task of its kind → a plain, directly-actionable row.
            if (children.length === 1) return <TaskRow key={kind} r={children[0]!} onCheck={toggle} doneBy={done.get(children[0]!.id) ?? null} note={notes.get(children[0]!.id) ?? null} />

            // Several of a kind → one titled, collapsible line.
            const isOpen = openGroups.has(kind)
            const gsev = maxSeverity(children)
            const groupDone = children.filter((c) => done.has(c.id)).length
            const allChildrenDone = groupDone === children.length
            return (
              <li key={kind} className={`overflow-hidden rounded-xl border transition-colors ${ring(gsev)}`}>
                <div className="flex items-center gap-2.5 px-3 py-2 text-sm">
                  <button
                    type="button"
                    onClick={() => markDone(children.map((c) => c.id), allChildrenDone)}
                    aria-label={allChildrenDone ? 'Tümünü geri al' : 'Tümünü tamamlandı olarak işaretle'}
                    title={allChildrenDone ? 'Tümünü geri al' : 'Tümünü tamamlandı olarak işaretle'}
                    className={`flex size-4 shrink-0 items-center justify-center rounded-[5px] border-2 transition-colors ${
                      allChildrenDone
                        ? 'border-success bg-success text-white'
                        : 'border-muted-foreground/50 hover:border-primary hover:bg-primary/10'
                    }`}
                  >
                    {allChildrenDone ? <CheckIcon className="size-3" strokeWidth={3} /> : null}
                  </button>
                  <button type="button" onClick={() => toggleGroup(kind)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <span className={`min-w-0 flex-1 font-medium ${allChildrenDone ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                      {groupTitle(kind, children.length)}
                    </span>
                    {/* How much of this group she has closed — the number she looks for at the end of
                        the day, without having to expand it. */}
                    {groupDone > 0 && !allChildrenDone ? (
                      <span className="shrink-0 text-xs text-muted-foreground">{groupDone}/{children.length} tamam</span>
                    ) : null}
                    <ChevronDownIcon className={`size-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>
                {isOpen ? (
                  <>
                    <ul className="divide-y divide-border/50 border-t border-border/50 bg-background/40">
                      {children.map((r) => (
                        <TaskRow key={r.id} r={r} onCheck={toggle} nested doneBy={done.get(r.id) ?? null} note={notes.get(r.id) ?? null} />
                      ))}
                    </ul>
                    {/* Grubun özeti — SATIRIN değil (owner, 2026-09-01). Günün toplamı bir satırın
                        sonunda dururken, o satırda o kadar para çekilmiş gibi okunuyordu. */}
                    {children[0]?.groupNote ? (
                      <p className="border-t border-border/50 bg-background/40 px-4 py-2.5 text-xs text-muted-foreground">
                        {children[0].groupNote}
                      </p>
                    ) : null}
                  </>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      {/* An item that leaves the list silently is the same lie as one that will not leave: the desk
          cannot tell "handled" from "gone missing". So the week-long cooldown says its own name.
          (owner, 2026-09-03) */}
      {snoozedCount > 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">
          {snoozedCount} iş yakın zamanda kapatıldığı için listede değil — hâlâ gerekiyorsa birkaç gün içinde
          geri gelir, o günkü notuyla birlikte.
        </p>
      ) : null}

      {doneCount > 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">
          {allDone ? 'Hepsini hallettin 👏 · ' : ''}
          {doneCount}/{rows.length} iş tamamlandı ·{' '}
          <button type="button" className="underline" onClick={() => markDone(rows.map((r) => r.id), true)}>
            sıfırla
          </button>
        </p>
      ) : null}
      {followingUp ? (
        <DebtFollowUpDialog
          row={followingUp}
          onClose={() => setFollowingUp(null)}
          onDone={() => {
            setFollowingUp(null)
            router.refresh()
          }}
          onCollected={(id) => {
            setFollowingUp(null)
            markDone([id])
          }}
        />
      ) : null}

      {calling ? (
        <LeadCallDialog
          row={calling}
          dayKey={dayKey}
          onClose={() => setCalling(null)}
          onDone={(entries) => {
            setCalling(null)
            setDone(new Map(entries.map((e) => [e.itemId, e.byName])))
            setNotes(new Map(entries.flatMap((e) => (e.note ? [[e.itemId, e.note] as const] : []))))
            // Seçilen sonuç sohbete yazıldı; satırın notu ve görünürlüğü sunucudan gelsin.
            router.refresh()
          }}
        />
      ) : null}
    </Section>
  )
}

// One task line — a checkbox to tick it off and a deep link to the tool that resolves it. `nested` drops
// its own border/rounding so it reads as a child inside an expanded group.
function TaskRow({ r, onCheck, nested, doneBy = null, note = null }: { r: Row; onCheck: (id: string) => void; nested?: boolean; doneBy?: string | null; note?: string | null }) {
  const done = doneBy !== null
  return (
    <li
      className={
        nested
          ? `flex items-start gap-2.5 px-3 py-2 text-sm ${done ? 'opacity-55' : ''}`
          : `flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm transition-colors ${done ? 'border-border opacity-55' : ring(r.severity)}`
      }
    >
      {/* Done keeps its colour tone but loses its alarm: the border drops back to plain and the row
          dims. It is still there, still tappable to undo — a tick is reversible, a disappearance is not. */}
      <button
        type="button"
        onClick={() => onCheck(r.id)}
        aria-label={done ? 'Geri al' : 'Tamamlandı olarak işaretle'}
        title={done ? 'Geri al' : 'Tamamlandı olarak işaretle'}
        className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[5px] border-2 transition-colors ${
          done ? 'border-success bg-success text-white' : 'border-muted-foreground/50 hover:border-primary hover:bg-primary/10'
        }`}
      >
        {done ? <CheckIcon className="size-3" strokeWidth={3} /> : null}
      </button>
      <Link href={r.href} className="flex min-w-0 flex-1 items-start gap-2">
        <span className="min-w-0 flex-1">
          <span className={`font-medium ${done ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{r.headline}</span>
          {r.note ? <span className="text-muted-foreground"> {r.note}</span> : null}
          {/* Who closed it — the point of moving these off one machine (owner, 2026-08-05). */}
          {done && doneBy ? <span className="ml-1 text-xs text-success">· {doneBy}</span> : null}
          {note ? <span className="ml-1 text-xs text-primary">· {note}</span> : null}
          {/* GEÇEN SEFER NE KONUŞULDU (owner, 2026-09-28). Bugünün tik notu yukarıdaki pembe satır;
              bu ise ÖNCEKİ kapanışın notu, satır soğumasını doldurup geri döndüğünde. İkisi aynı anda
              görünmez — bugün tiklenen bir satır zaten dün kapatılmış olamaz. */}
          {!done && r.lastNote ? (
            <span className="mt-0.5 block text-xs text-muted-foreground">
              ↩ {new Date(r.lastNote.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}: {r.lastNote.text}
              {r.lastNote.byName ? ` · ${r.lastNote.byName}` : ''}
            </span>
          ) : null}
          {/* Takip notu: tik notundan farkı KALICI olması — borç kapanana kadar her gün burada. */}
          {r.followUp ? (
            <span className="mt-0.5 block text-xs text-warning">
              📌 {r.followUp.note || (r.followUp.kind === 'iptal' ? 'İptal etmek istiyor' : 'Takipte')}
              <span className="text-muted-foreground">
                {' · '}
                {r.followUp.byName}
                {r.followUp.dueAt ? ` · ${new Date(r.followUp.dueAt - 86_400_000).toLocaleDateString('tr-TR')} dedi` : ''}
              </span>
            </span>
          ) : null}
        </span>
        <ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  )
}

// ── TAHSİLAT TAKİBİ (owner, 2026-09-18) ─────────────────────────────────────────────────────
//
// *"Tıklayınca not olsun — ödeme yapacak şu gün falan diye, ya da iptal edecek."*
//
// Dört çıkış var ve hepsi ayrı iş: para ALINDI (satır kapanır), bir güne SÖZLENDİ (satır o güne
// kadar susar, not durur), üye AYRILMAK istiyor (not üyenin kendi kaydına da yazılır), ya da
// ULAŞILAMADI (not durur, satır yarın yine gelir). Tek bir "tamamlandı" tiki bu dördünü aynı
// torbaya koyuyordu ve ertesi gün kimse ne konuşulduğunu hatırlamıyordu.
function DebtFollowUpDialog({
  row,
  onClose,
  onDone,
  onCollected,
}: {
  row: Row
  onClose: () => void
  onDone: () => void
  onCollected: (id: string) => void
}) {
  const [note, setNote] = useState(row.followUp?.note ?? '')
  const [dueDate, setDueDate] = useState('')
  const [busy, setBusy] = useState(false)
  // Satır kimliği: `outstanding_balance__{memberId}__{saleId}`.
  const memberId = row.id.split('__')[1] ?? ''

  async function kaydet(kind: 'odeyecek' | 'iptal' | 'ulasilamadi') {
    if (!memberId) {
      toast.error('Üye bulunamadı.')
      return
    }
    setBusy(true)
    try {
      await setFollowUpAction({ memberId, kind, note, ...(kind === 'odeyecek' && dueDate ? { dueDate } : {}) })
      toast.success(kind === 'iptal' ? 'Not kaydedildi ve üyenin kaydına işlendi.' : 'Takip notu kaydedildi.')
      onDone()
    } catch (e) {
      toast.error(isStaleDeployment(e) ? STALE_DEPLOYMENT_MESSAGE : 'Kaydedilemedi.')
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tahsilat takibi</DialogTitle>
          <DialogDescription className="truncate">{row.headline}</DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Not</label>
          <Input
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="ör. maaşını alınca ödeyecek · eşiyle konuşacak"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Ne zaman ödeyecek? (isteğe bağlı)</label>
          <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          <p className="text-xs text-muted-foreground">
            Tarih girerseniz bu satır o güne kadar listede çıkmaz; notunuz yerinde durur. Tarih geçince geri gelir.
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <Button variant="outline" disabled={busy} onClick={() => void kaydet('ulasilamadi')}>
            Ulaşılamadı
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void kaydet('iptal')}>
            İptal edecek
          </Button>
          <Button disabled={busy} onClick={() => void kaydet('odeyecek')}>
            Ödeyecek
          </Button>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => onCollected(row.id)}
          className="text-xs text-success underline underline-offset-2 disabled:opacity-50"
        >
          Parayı aldım — bu işi kapat
        </button>
        <p className="text-xs text-muted-foreground">
          &ldquo;İptal edecek&rdquo; notu üyenin kendi kaydına da yazılır; borç kapansa bile orada kalır.
        </p>
      </DialogContent>
    </Dialog>
  )
}

// ── ARAMA SONUCU (owner, 2026-09-04) ────────────────────────────────────────────────────────
//
// *"Bunlara not ekleyebilsin: aradım açmadı, aradım gelecek gibi."*
//
// 2026-12-17 (owner): üç düğme yerine açılır liste — Devam ediyor · Düşünecek, dönecek · Düşünmüyor ·
// Aradım, açmadı. Satırın panoda ne zaman susacağı seçimden çıkar (lib/lead-visibility.ts).
//
// Üç düğme, çünkü resepsiyonun günde kırk kez yapacağı bir iş yazı işine dönüştürülemez. Not
// İSTEĞE BAĞLI: boş bırakılırsa sonucun kendisi yazılıyor ("Arandı, açmadı"). Zorunlu bir metin
// alanı, üç tıkla biten işi bir forma çevirir ve o form doldurulmadığı için kayıt hiç tutulmaz.
//
// Kalıcı kayıt lead'in `Interaction` geçmişine gidiyor (kind `call` + outcome) — bir hafta sonra
// satır geri geldiğinde "geçen sefer ne olmuştu" sorusunun cevabı orada.
export function LeadCallDialog({
  row,
  dayKey,
  onClose,
  onDone,
}: {
  row: Pick<Row, 'id' | 'headline'>
  dayKey: string
  onClose: () => void
  onDone: (entries: readonly { itemId: string; byName: string; note?: string }[]) => void
}) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  // Satır kimliği `wa:{telefon}` — lead kimliği burada yok, sunucu telefondan buluyor.
  const phone = row.id.startsWith('wa:') ? row.id.slice(3) : ''

  // Sonuçlar AYAR (owner, 2026-12-23) — pencere açılınca okunur. Seçmek zorunlu değil: yalnızca not da kaydedilir.
  const [outcomes, setOutcomes] = useState<readonly LeadOutcome[] | null>(null)
  const [canEdit, setCanEdit] = useState(false)
  const [outcomeId, setOutcomeId] = useState<string>(NONE)
  const [remind, setRemind] = useState<ReminderOption | typeof NONE>(NONE)
  useEffect(() => {
    getLeadOutcomesAction()
      .then((r) => {
        setOutcomes(r.outcomes)
        setCanEdit(r.canEdit)
      })
      .catch(() => setOutcomes([]))
  }, [])

  const chosen = outcomes?.find((o) => o.id === outcomeId) ?? null
  const askReminder = !chosen?.closesLead
  const reminderRequired = chosen?.askReminder === true
  const missing = !chosen && !note.trim() ? 'Bir sonuç seçin ya da not yazın.' : reminderRequired && remind === NONE ? 'Hatırlatma tarihi seçin.' : null

  async function kaydet() {
    if (missing) return
    setBusy(true)
    try {
      const entries = await recordLeadCallAction({
        dayKey,
        itemId: row.id,
        phone,
        outcome: chosen?.id ?? null,
        note,
        remind: askReminder && remind !== NONE ? remind : null,
      })
      toast.success('Kaydedildi.')
      onDone(entries)
    } catch (e) {
      toast.error(isStaleDeployment(e) ? STALE_DEPLOYMENT_MESSAGE : 'Kaydedilemedi.')
      setBusy(false)
    }
  }

  const hint = chosen?.closesLead
    ? 'Bir daha gelmez; Satış Hunisi’nde kaybedildi olur. Yeniden yazarsa gelir.'
    : remind !== NONE
      ? `${REMINDER_OPTIONS.find((o) => o.id === remind)?.label ?? ''} sabah notuyla listeye döner; o arada yazarsa hemen gelir.`
      : 'Hatırlatma seçilmezse 3 gün sonra notuyla listeye döner; o arada yazarsa hemen gelir.'

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Lead sonucu</DialogTitle>
          <DialogDescription className="truncate">{row.headline}</DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Ne dedi? (isteğe bağlı)</label>
            {canEdit ? (
              <Link href="/settings?tab=tanimlar#lead-sonuclari" className="text-xs font-medium text-primary hover:underline">
                Düzenle
              </Link>
            ) : null}
          </div>
          <Select value={outcomeId} onValueChange={(v) => setOutcomeId((v as string | null) ?? NONE)}>
            <SelectTrigger className="w-full">
              <SelectValue>{chosen?.label ?? (outcomes ? '— seçilmedi —' : 'Yükleniyor…')}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>— seçilmedi —</SelectItem>
              {(outcomes ?? []).map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Not{chosen ? ' (isteğe bağlı)' : ''}</label>
          <Input
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="ör. cumartesi gelecek · eşiyle konuşacak"
          />
        </div>

        {askReminder ? (
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Bana hatırlat{reminderRequired ? '' : ' (isteğe bağlı)'}</label>
            <div className="flex flex-wrap gap-1.5">
              {REMINDER_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setRemind(remind === o.id ? NONE : o.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    remind === o.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-muted'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="text-xs text-muted-foreground">{hint}</p>

        <Button disabled={busy || missing !== null || outcomes === null} onClick={() => void kaydet()}>
          Kaydet
        </Button>
        {missing && (chosen || note.trim()) ? <p className="text-xs text-warning">{missing}</p> : null}
        <p className="text-xs text-muted-foreground">
          Sohbetten cevap verdiyseniz satır kendiliğinden düşer; kişi yeniden yazarsa geri gelir.
        </p>
      </DialogContent>
    </Dialog>
  )
}

/** Select'te "seçilmedi" değeri — boş dize Select'te değer sayılmıyor. */
const NONE = '__none__'
