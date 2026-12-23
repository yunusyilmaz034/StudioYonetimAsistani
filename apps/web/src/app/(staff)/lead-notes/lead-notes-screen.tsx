'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { followUpLabel, type LeadOutcome } from '@/lib/lead-visibility'
import { getLeadOutcomesAction } from '@/server/actions/checklist'
import { listLeadNotesAction } from '@/server/actions/lead-notes'
import type { LeadNote } from '@/server/lead-notes'

import { LeadCallDialog } from '../daily-checklist'

// LEAD NOTLARI (owner, 2026-12-23): *"notların hepsi … tek ekranda yönetebilelim; ne not etti ne dedi resepsiyon,
// tarih filtresi, ne dedi filtresi, hatırlatma filtresi, wp ve instagram ayrı."*
//
// Tarih aralığı sunucudan okunur; geri kalan filtreler eldeki listede — resepsiyonun elinin altında anında değişir.

const DAY = 86_400_000
const ALL = '__all__'
const NONE = '__none__'

const RANGES = [
  { id: 'today', label: 'Bugün', days: 0 },
  { id: '7', label: '7 gün', days: 7 },
  { id: '30', label: '30 gün', days: 30 },
  { id: '90', label: '90 gün', days: 90 },
  { id: '365', label: '1 yıl', days: 365 },
] as const

type Reminder = 'all' | 'pending' | 'due' | 'none'
const REMINDER_FILTER: readonly { id: Reminder; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'pending', label: 'Bekleyen' },
  { id: 'due', label: 'Zamanı geldi' },
  { id: 'none', label: 'Hatırlatma yok' },
]

const fold = (s: string) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i')
const istDay = (ms: number) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
const dayStart = (ymd: string) => Date.parse(`${ymd}T00:00:00+03:00`)
const when = (ms: number) =>
  new Date(ms).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
const dateOnly = (ms: number) => new Date(ms).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', weekday: 'short' })

function Chips<T extends string>({ value, options, onChange }: { value: T; options: readonly { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            value === o.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-muted'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function LeadNotesScreen() {
  const today = istDay(Date.now())
  const [from, setFrom] = useState(istDay(Date.now() - 30 * DAY))
  const [to, setTo] = useState(today)
  const [notes, setNotes] = useState<readonly LeadNote[] | null>(null)
  const [outcomes, setOutcomes] = useState<readonly LeadOutcome[]>([])

  const [channel, setChannel] = useState<'all' | 'whatsapp' | 'instagram'>('all')
  const [outcome, setOutcome] = useState<string>(ALL)
  const [reminder, setReminder] = useState<Reminder>('all')
  const [by, setBy] = useState<string>(ALL)
  const [q, setQ] = useState('')
  const [latestOnly, setLatestOnly] = useState<'all' | 'latest'>('all')
  const [writing, setWriting] = useState<LeadNote | null>(null)

  const load = useCallback(async () => {
    try {
      setNotes(await listLeadNotesAction({ fromMs: dayStart(from), toMs: dayStart(to) + DAY }))
    } catch {
      toast.error('Notlar okunamadı.')
      setNotes([])
    }
  }, [from, to])

  useEffect(() => {
    void load()
  }, [load])
  useEffect(() => {
    getLeadOutcomesAction()
      .then((r) => setOutcomes(r.outcomes))
      .catch(() => undefined)
  }, [])

  const now = Date.now()
  // Hatırlatma yalnızca kişinin SON notunda geçerli: sonradan yeni not yazıldıysa eskisinin hatırlatması düştü.
  const latestIds = useMemo(() => {
    const seen = new Set<string>()
    const ids = new Set<string>()
    for (const n of notes ?? []) {
      if (seen.has(n.convKey)) continue
      seen.add(n.convKey)
      ids.add(n.id)
    }
    return ids
  }, [notes])
  const reminderOf = (n: LeadNote): Exclude<Reminder, 'all'> =>
    typeof n.remindAt === 'number' && latestIds.has(n.id) ? (n.remindAt > now ? 'pending' : 'due') : 'none'

  // Ne dedi seçenekleri: ayardaki sonuçlar + verideki (silinmiş/adı değişmiş) adlar.
  const outcomeOptions = useMemo(() => {
    const m = new Map<string, string>()
    for (const o of outcomes) m.set(o.id, o.label)
    for (const n of notes ?? []) if (n.status && !m.has(n.status)) m.set(n.status, followUpLabel(n) || n.status)
    return [...m]
  }, [outcomes, notes])
  const people = useMemo(() => [...new Set((notes ?? []).map((n) => n.byName ?? '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr')), [notes])

  const shown = useMemo(() => {
    let list = [...(notes ?? [])]
    if (latestOnly === 'latest') {
      const seen = new Set<string>()
      list = list.filter((n) => (seen.has(n.convKey) ? false : (seen.add(n.convKey), true)))
    }
    const fq = fold(q.trim())
    return list.filter(
      (n) =>
        (channel === 'all' || n.channel === channel) &&
        (outcome === ALL || (outcome === NONE ? !n.status : n.status === outcome)) &&
        (reminder === 'all' || reminderOf(n) === reminder) &&
        (by === ALL || n.byName === by) &&
        (!fq || fold(`${n.name} ${n.note} ${followUpLabel(n)}`).includes(fq)),
    )
  }, [notes, latestOnly, channel, outcome, reminder, by, q])

  const count = (pred: (n: LeadNote) => boolean) => shown.filter(pred).length
  const rangeId = RANGES.find((r) => to === today && from === istDay(Date.now() - r.days * DAY))?.id ?? 'custom'

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Lead Notları"
        description="Panodaki “Lead sonucu” kayıtlarının tamamı — kim, ne zaman, ne dedi, ne zaman hatırlatılacak."
      />

      <div className="space-y-3 rounded-xl border border-border bg-card p-3">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Tarih</span>
          <div className="flex flex-wrap items-center gap-2">
            <Chips
              value={rangeId as string}
              options={RANGES.map((r) => ({ id: r.id as string, label: r.label }))}
              onChange={(id) => {
                const r = RANGES.find((x) => x.id === id)!
                setFrom(istDay(Date.now() - r.days * DAY))
                setTo(today)
              }}
            />
            <div className="flex items-center gap-1.5">
              <Input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} className="h-8 w-36" />
              <span className="text-xs text-muted-foreground">–</span>
              <Input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} className="h-8 w-36" />
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Kanal</span>
            <Chips
              value={channel}
              options={[
                { id: 'all', label: 'Tümü' },
                { id: 'whatsapp', label: 'WhatsApp' },
                { id: 'instagram', label: 'Instagram' },
              ]}
              onChange={setChannel}
            />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Hatırlatma</span>
            <Chips value={reminder} options={REMINDER_FILTER} onChange={setReminder} />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Ne dedi</span>
            <Select value={outcome} onValueChange={(v) => setOutcome((v as string | null) ?? ALL)}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {outcome === ALL ? 'Tümü' : outcome === NONE ? '— seçilmedi (yalnız not) —' : (outcomeOptions.find(([id]) => id === outcome)?.[1] ?? outcome)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Tümü</SelectItem>
                {outcomeOptions.map(([id, label]) => (
                  <SelectItem key={id} value={id}>
                    {label}
                  </SelectItem>
                ))}
                <SelectItem value={NONE}>— seçilmedi (yalnız not) —</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Yazan</span>
            <Select value={by} onValueChange={(v) => setBy((v as string | null) ?? ALL)}>
              <SelectTrigger className="w-full">
                <SelectValue>{by === ALL ? 'Herkes' : by}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Herkes</SelectItem>
                {people.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="İsim ya da notta ara…" className="h-8 max-w-xs" />
          <Chips
            value={latestOnly}
            options={[
              { id: 'all', label: 'Tüm notlar' },
              { id: 'latest', label: 'Kişi başı son not' },
            ]}
            onChange={setLatestOnly}
          />
        </div>
      </div>

      {notes === null ? (
        <p className="text-sm text-muted-foreground">Yükleniyor…</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            <b className="text-foreground">{shown.length}</b> not · {count((n) => n.channel === 'whatsapp')} WhatsApp ·{' '}
            {count((n) => n.channel === 'instagram')} Instagram · {count((n) => reminderOf(n) === 'pending')} bekleyen hatırlatma ·{' '}
            {count((n) => reminderOf(n) === 'due')} zamanı gelen
          </p>
          {shown.length === 0 ? (
            <p className="rounded-xl border border-border bg-card px-3 py-3 text-sm text-muted-foreground">Bu filtrelerle not yok.</p>
          ) : (
            <ul className="space-y-1.5">
              {shown.map((n) => {
                const r = reminderOf(n)
                const label = followUpLabel(n)
                return (
                  <li key={n.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-sm sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">{n.name}</span>
                        <Badge variant="outline">{n.channel === 'instagram' ? 'Instagram' : 'WhatsApp'}</Badge>
                        {label ? <Badge variant={n.closesLead ? 'destructive' : 'secondary'}>{label}</Badge> : null}
                        {r === 'pending' ? (
                          <span className="text-xs text-muted-foreground">⏰ {dateOnly(n.remindAt!)} hatırlatılacak</span>
                        ) : r === 'due' ? (
                          <span className="text-xs font-medium text-warning">⏰ {dateOnly(n.remindAt!)} — zamanı geldi</span>
                        ) : null}
                      </div>
                      {n.note ? <p className="text-foreground">{n.note}</p> : null}
                      <p className="text-xs text-muted-foreground">
                        {when(n.at)}
                        {n.byName ? ` · ${n.byName}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => setWriting(n)}>
                        Yeni not
                      </Button>
                      <Button size="sm" variant="ghost" render={<Link href={`/conversations?phone=${encodeURIComponent(n.convKey)}`} />}>
                        Sohbeti aç
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {writing ? (
        <LeadCallDialog
          row={{ id: `${writing.channel === 'instagram' ? 'ig' : 'wa'}:${writing.convKey}`, headline: `${writing.name} (${writing.channel === 'instagram' ? 'Instagram' : 'WhatsApp'})` }}
          dayKey={today}
          onClose={() => setWriting(null)}
          onDone={() => {
            setWriting(null)
            void load()
          }}
        />
      ) : null}
    </main>
  )
}
