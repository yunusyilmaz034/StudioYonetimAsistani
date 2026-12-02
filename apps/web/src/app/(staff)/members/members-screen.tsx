'use client'

import { foldTr } from '@/lib/fold-tr'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowDownUpIcon, LockIcon, LockOpenIcon, PlusIcon, SearchIcon, SendIcon, UsersIcon } from 'lucide-react'


import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { FILTERS, KIND_LABEL, matches, packageKindOf, STATE_LABEL, type MemberBadges, type MemberFilter, type PackageKind } from '@/lib/members/filters'
import type { MemberRow } from '@/server/members-query'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { ReportPinGate } from '../reports/pin-gate'
import { lockDeskAction } from '@/server/actions/report-pin'
import { MemberForm } from './member-form'

// Only the tombstone needs its own word here — the three living states come from STATE_LABEL, which
// is derived and shared, so this screen and the member's own card can never disagree about her.
const DELETED_LABEL = 'Silindi'

// Compact list formatters (PF — package glance columns).
const dm = (ms: number) => new Date(ms).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })
const tlTRY = (kurus: number) => `${(kurus / 100).toLocaleString('tr-TR')} ₺`
// ── SÜTUN, BAKILAN FİLTREYİ İZLER (owner, 2026-09-19) ────────────────────────────────────────
//
// *"Pilates'te fitness paketi gördüm; hem fitness hem pilates varsa burada pilates desin."* Filtre
// doğru üyeyi buluyordu — o üyenin AYRICA pilates paketi var — ama Paket sütunu her zaman "en geç
// biten" paketi yazıyordu, çünkü satır tek bir birincil paket taşıyordu. Kategori filtresi açıkken
// satır artık o kategorinin paketini gösterir: aynı kategoride birden fazlaysa aktif olan kazanır.
// Filtre kategori değilse (Tümü, Borçlu, Bitecek…) hiçbir şey değişmez — orada "en geç biten" doğru
// cevaptır, çünkü üyeyi en uzun süre aktif tutan pakettir.
const FILTRE_KATEGORI: Partial<Record<MemberFilter, string>> = {
  pilates: 'pilates_group',
  fitness: 'fitness',
  pt: 'private',
}
const paketeGore = (m: MemberRow, f: MemberFilter): MemberRow => {
  const kategori = FILTRE_KATEGORI[f]
  if (!kategori) return m
  const eslesen = m.packages.filter((p) => p.category === kategori)
  const sec = eslesen.find((p) => p.active) ?? eslesen[0]
  return sec
    ? {
        ...m,
        activePackageName: sec.name,
        activeFrom: sec.from,
        activeUntil: sec.until,
        remainingDays: sec.remainingDays,
        creditsAvailable: sec.credits,
      }
    : m
}

// Bitecek / Kredisi azalan altında tür seçiliyse satır O türün ilgili paketini gösterir (owner, 2026-11-03).
const paketeTureGore = (m: MemberRow, f: MemberFilter, tur: PackageKind | null): MemberRow => {
  if (!tur || (f !== 'expiring' && f !== 'low_credits')) return m
  const uygun = m.packages.filter((p) => p.active && packageKindOf(p) === tur)
  const sec = f === 'expiring' ? [...uygun].sort((a, b) => a.until - b.until)[0] : uygun.find((p) => p.credits !== null)
  return sec
    ? { ...m, activePackageName: sec.name, activeFrom: sec.from, activeUntil: sec.until, remainingDays: sec.remainingDays, creditsAvailable: sec.credits }
    : m
}
// ── TÜR SEÇİLİNCE PAKETE GÖRE (owner, 2026-11-05) ──────────────────────────────────────────────
// *"fitness seçtim altında aylık 3 aylık 6 aylık 12 aylık şeklinde onları da görelim"* — a type chip
// (Pilates / Fitness / PT / Hibrit) opens a row of its live packages by name. A member matches a name if
// one of her LIVE packages of that type carries it; the row then shows that package.
const TUR_FILTRESI: Partial<Record<MemberFilter, PackageKind>> = { pilates: 'pilates', fitness: 'fitness', pt: 'pt', hybrid: 'hybrid' }
const turPaketleri = (m: MemberRow, f: MemberFilter) => {
  const k = TUR_FILTRESI[f]
  return k ? m.packages.filter((p) => p.active && packageKindOf(p) === k) : []
}
const pakettenGore = (m: MemberRow, f: MemberFilter, ad: string | null): MemberRow => {
  if (!ad) return m
  const sec = turPaketleri(m, f).find((p) => p.name === ad)
  return sec
    ? { ...m, activePackageName: sec.name, activeFrom: sec.from, activeUntil: sec.until, remainingDays: sec.remainingDays, creditsAvailable: sec.credits }
    : m
}

const turleri = (f: MemberFilter, b: MemberBadges): readonly PackageKind[] =>
  f === 'expiring' ? b.expiringKinds : f === 'low_credits' ? b.lowCreditKinds : []

const dateRange = (m: MemberRow) => (m.activeFrom != null && m.activeUntil != null ? `${dm(m.activeFrom)} – ${dm(m.activeUntil)}` : '—')
const daysLeft = (m: MemberRow) => (m.remainingDays != null ? `${m.remainingDays} gün` : '—')
// null credits on an ACTIVE (period) package reads "Sınırsız"; no active package reads "—".
const creditsLabel = (m: MemberRow) => (m.activeUntil == null ? '—' : m.creditsAvailable != null ? String(m.creditsAvailable) : 'Sınırsız')

const PAGE_SIZE = 10

// The page numbers to draw: all of them when there are few, otherwise a window around the current one
// with gaps — 1 … 4 5 [6] 7 8 … 20.
function pageWindow(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages: (number | 'gap')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) pages.push('gap')
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < total - 1) pages.push('gap')
  pages.push(total)
  return pages
}

export function MembersScreen({
  members,
  defaultBranchId,
  initialCreate = false,
  countsLocked = false,
  deskPinDefault = false,
}: {
  members: readonly MemberRow[]
  defaultBranchId: string | null
  initialCreate?: boolean
  /**
   * Resepsiyon Special kapalı ([[OR-137]]): liste ve filtreler ÇALIŞIR, ama toplam üye sayısı ve
   * filtrelerin sayıları gösterilmez (owner, 2026-12-01: "üye listesini de görsün ama üstteki filtreleri,
   * toplam sayıyı şifre ile görebilsin").
   */
  countsLocked?: boolean
  deskPinDefault?: boolean
}) {
  const router = useRouter()
  const [pinOpen, setPinOpen] = useState(false)
  // Kilitliyken sayı yerine HİÇBİR ŞEY yazılır — "0" ya da "•" bir sayı gibi okunur.
  const sayi = (v: number): number | null => (countsLocked ? null : v)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<MemberFilter>('all')
  // Bitecek / Kredisi azalan'ın alt ayrımı (owner, 2026-11-03). null = hepsi. Ana süzgeç değişince sıfırlanır.
  const [tur, setTur] = useState<PackageKind | null>(null)
  // Tür çipinin altındaki paket adı (owner, 2026-11-05). null = hepsi. Ana süzgeç değişince sıfırlanır.
  const [paket, setPaket] = useState<string | null>(null)
  // Default: newest first — the list you scan after adding someone is the one that ends with her
  // (owner, PF-33). A-Z stays one tap away.
  const [sort, setSort] = useState<'newest' | 'name'>('newest')
  const [formOpen, setFormOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [showAll, setShowAll] = useState(false)

  // Quick action (?new=1) — open the create form once on mount.
  const opened = useRef(false)
  useEffect(() => {
    if (opened.current) return
    opened.current = true
    if (initialCreate) setFormOpen(true)
  }, [initialCreate])

  // Search AND filter — they compose. "Bitecek paketi olanlar arasında Ayşe hangisiydi?" is one
  // question, not two screens.
  const filtered = useMemo(() => {
    const q = foldTr(query.trim())
    const digits = query.replace(/\D/g, '')
    const rows = members.filter((m) => {
      if (!matches(filter, m.badges)) return false
      if (tur && !turleri(filter, m.badges).includes(tur)) return false
      if (paket && !turPaketleri(m, filter).some((p) => p.name === paket)) return false
      if (!q && !digits) return true
      return (
        foldTr(m.fullName).includes(q) ||
        (digits.length > 0 && m.phoneNormalized.includes(digits))
      )
    })
    return [...rows]
      .sort((a, b) => (sort === 'newest' ? b.joinedAt - a.joinedAt : a.fullName.localeCompare(b.fullName, 'tr')))
      .map((m) => pakettenGore(paketeTureGore(paketeGore(m, filter), filter, tur), filter, paket))
  }, [members, query, filter, sort, tur, paket])

  // Paginate the (already filtered) list to 10 a page. Reset to page 1 whenever the search or filter
  // changes so a narrowing search never strands you on an empty page 7; `currentPage` clamps to range.
  useEffect(() => {
    setPage(1)
  }, [query, filter, sort, tur, paket])
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageItems = showAll ? filtered : filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  // The count on each chip is the point of the chip. "Bitecek" is a word; "Bitecek 4" is a morning's
  // work — and a zero tells her, truthfully, that there is nothing to do there today.
  const counts = useMemo(
    () =>
      Object.fromEntries(
        FILTERS.map((f) => [f.id, members.filter((m) => matches(f.id, m.badges)).length]),
      ) as Record<MemberFilter, number>,
    [members],
  )

  // Alt çipler: yalnız Bitecek ve Kredisi azalan'da, sayısı sıfır olmayan türler. Sıra sabit.
  const altTurler = useMemo(() => {
    if (filter !== 'expiring' && filter !== 'low_credits') return []
    const ana = members.filter((m) => matches(filter, m.badges))
    return (['pilates', 'fitness', 'hybrid', 'pt'] as const)
      .map((k) => ({ k, n: ana.filter((m) => turleri(filter, m.badges).includes(k)).length }))
      .filter((x) => x.n > 0)
  }, [members, filter])

  // Paket çipleri: seçili türün canlı paketleri, adıyla ve üye sayısıyla; "1 Aylık, 3 Aylık, 12 Aylık" sırası.
  const paketler = useMemo(() => {
    if (!TUR_FILTRESI[filter]) return []
    const n = new Map<string, number>()
    for (const m of members) {
      if (!matches(filter, m.badges)) continue
      for (const ad of new Set(turPaketleri(m, filter).map((p) => p.name))) n.set(ad, (n.get(ad) ?? 0) + 1)
    }
    return [...n.entries()].sort((a, b) => a[0].localeCompare(b[0], 'tr', { numeric: true }))
  }, [members, filter])

  function open(m: MemberRow) {
    router.push(`/members/${m.id}`)
  }
  function onFormDone() {
    setFormOpen(false)
    router.refresh()
  }

  const searching = query.trim().length > 0

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Üyeler"
        description={countsLocked ? 'Üye listesi' : `${members.length} üye`}
        actions={
          <div className="flex gap-2">
            {/* The portal rollout lives one click from the member list — that is where reception
                already is when she wonders who still has no account. */}
            <Link href="/members/invite">
              <Button variant="outline" className="min-h-11 sm:min-h-0">
                <SendIcon />
                Portala davet
              </Button>
            </Link>
            <Button className="min-h-11 sm:min-h-0" onClick={() => setFormOpen(true)}>
              <PlusIcon />
              Yeni Üye
            </Button>
          </div>
        }
      />

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <SearchIcon className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="İsim veya telefon ara…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {searching ? (
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            {countsLocked ? filtered.length : `${filtered.length} / ${members.length}`}
          </span>
        ) : null}
        {/* Sort toggle (PF-33): default newest, one tap to A–Z. */}
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => setSort((s) => (s === 'newest' ? 'name' : 'newest'))}
          title="Sıralama"
        >
          <ArrowDownUpIcon />
          <span className="hidden sm:inline">{sort === 'newest' ? 'Son eklenen' : 'A–Z'}</span>
        </Button>
      </div>

      {/* The filters (v1.27 S7). Search answers a question you already know the answer to — "where is
          Ayşe?". These answer the ones reception actually has at 09:00, and none of them can be typed
          into a search box. A chip with a zero stays visible: it is the answer "nobody", and that is
          worth knowing. */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setFilter(f.id)
              setTur(null)
              setPaket(null)
            }}
            className={`min-h-9 rounded-full border px-3 text-xs transition-colors ${
              f.id === filter
                ? 'border-primary bg-primary-soft font-medium text-primary'
                : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {f.label}
            {sayi(counts[f.id]) !== null ? <span className="ml-1.5 tabular-nums opacity-70">{counts[f.id]}</span> : null}
          </button>
        ))}
        {countsLocked ? (
          <button
            type="button"
            onClick={() => setPinOpen(true)}
            className="flex min-h-9 items-center gap-1 rounded-full border border-dashed border-border px-3 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LockIcon className="size-3.5" /> Sayıları göster
          </button>
        ) : (
          // Açıkken kapatma (owner, 2026-12-02) — 15 dakikayı beklemeden sayıları yeniden gizler.
          <button
            type="button"
            onClick={() => void lockDeskAction().then(() => window.location.reload())}
            className="flex min-h-9 items-center gap-1 rounded-full border border-dashed border-border px-3 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LockOpenIcon className="size-3.5" /> Kilitle
          </button>
        )}
      </div>
      {pinOpen ? (
        <Dialog open onOpenChange={(o) => !o && setPinOpen(false)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader className="sr-only">
              <DialogTitle>Resepsiyon Special</DialogTitle>
              <DialogDescription>Sayıları görmek için şifreyi girin.</DialogDescription>
            </DialogHeader>
            <ReportPinGate kind="desk" varsayilan={deskPinDefault} title="Üye sayıları" onUnlocked={() => window.location.reload()} />
          </DialogContent>
        </Dialog>
      ) : null}

      {altTurler.length > 0 ? (
        <div className="-mt-1 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{filter === 'expiring' ? 'Bitecek paket:' : 'Kredisi azalan paket:'}</span>
          {[{ k: null, n: members.filter((m) => matches(filter, m.badges)).length } as { k: PackageKind | null; n: number }, ...altTurler].map(({ k, n }) => (
            <button
              key={k ?? 'hepsi'}
              type="button"
              onClick={() => setTur(k)}
              className={`min-h-8 rounded-full border px-3 text-xs transition-colors ${
                k === tur ? 'border-primary bg-primary-soft font-medium text-primary' : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {k ? KIND_LABEL[k] : 'Hepsi'}
              {sayi(n) !== null ? <span className="ml-1.5 tabular-nums opacity-70">{n}</span> : null}
            </button>
          ))}
        </div>
      ) : null}

      {paketler.length > 1 ? (
        <div className="-mt-1 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Paket:</span>
          {[[null, counts[filter]] as [string | null, number], ...paketler].map(([ad, n]) => (
            <button
              key={ad ?? 'hepsi'}
              type="button"
              onClick={() => setPaket(ad)}
              className={`min-h-8 rounded-full border px-3 text-xs transition-colors ${
                ad === paket ? 'border-primary bg-primary-soft font-medium text-primary' : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {ad ?? 'Hepsi'}
              {sayi(n) !== null ? <span className="ml-1.5 tabular-nums opacity-70">{n}</span> : null}
            </button>
          ))}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title={query ? 'Eşleşen üye yok' : 'Henüz üye yok'}
          description={query ? 'Aramayı değiştirin.' : 'İlk üyeyi ekleyin.'}
          action={
            query ? undefined : (
              <Button onClick={() => setFormOpen(true)}>
                <PlusIcon />
                Yeni Üye
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Mobile: one card, rows inside — not a stack of boxes (Doc 09 §9). */}
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-sm md:hidden">
            {pageItems.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => open(m)}
                className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition-colors hover:bg-primary-soft/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{m.fullName}</p>
                  <p className="truncate text-xs tabular-nums text-muted-foreground">{m.phone}</p>
                  {m.activePackageName != null ? (
                    <p className="truncate text-xs text-foreground">{m.activePackageName}</p>
                  ) : null}
                  {m.activeUntil != null ? (
                    <p className="truncate text-xs tabular-nums text-muted-foreground">
                      {dateRange(m)} · {daysLeft(m)}
                      {m.creditsAvailable != null ? ` · ${m.creditsAvailable} kredi` : ''}
                      {m.balanceDueKurus > 0 ? ` · ${tlTRY(m.balanceDueKurus)}` : ''}
                    </p>
                  ) : null}
                </div>
                <MemberBadgeCell status={m.status} badges={m.badges} />
              </button>
            ))}
          </div>

          {/* Desktop: table on one surface. */}
          <div className="hidden overflow-hidden rounded-xl border border-border bg-card shadow-sm md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="px-4 text-[0.6875rem] font-medium tracking-wide uppercase text-muted-foreground">
                    Ad Soyad
                  </TableHead>
                  <TableHead className="px-4 text-[0.6875rem] font-medium tracking-wide uppercase text-muted-foreground">
                    Telefon
                  </TableHead>
                  <TableHead className="px-4 text-[0.6875rem] font-medium tracking-wide whitespace-nowrap uppercase text-muted-foreground">
                    Paket
                  </TableHead>
                  <TableHead className="px-4 text-[0.6875rem] font-medium tracking-wide whitespace-nowrap uppercase text-muted-foreground">
                    Başl.–Bitiş
                  </TableHead>
                  <TableHead className="px-4 text-right text-[0.6875rem] font-medium tracking-wide whitespace-nowrap uppercase text-muted-foreground">
                    Kalan gün
                  </TableHead>
                  <TableHead className="px-4 text-right text-[0.6875rem] font-medium tracking-wide whitespace-nowrap uppercase text-muted-foreground">
                    Kalan kredi
                  </TableHead>
                  <TableHead className="px-4 text-right text-[0.6875rem] font-medium tracking-wide whitespace-nowrap uppercase text-muted-foreground">
                    Bakiye
                  </TableHead>
                  <TableHead className="w-32 px-4 text-[0.6875rem] font-medium tracking-wide whitespace-nowrap uppercase text-muted-foreground">
                    Durum
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.map((m) => (
                  <TableRow
                    key={m.id}
                    onClick={() => open(m)}
                    className="cursor-pointer transition-colors hover:bg-primary-soft/40"
                  >
                    <TableCell className="px-4 py-3 font-medium text-foreground">{m.fullName}</TableCell>
                    <TableCell className="px-4 py-3 tabular-nums text-muted-foreground">{m.phone}</TableCell>
                    <TableCell className="px-4 py-3 text-foreground">
                      <span className="block max-w-[14rem] truncate" title={m.activePackageName ?? undefined}>
                        {m.activePackageName ?? '—'}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3 tabular-nums whitespace-nowrap text-muted-foreground">{dateRange(m)}</TableCell>
                    <TableCell className="px-4 py-3 text-right tabular-nums text-muted-foreground">{daysLeft(m)}</TableCell>
                    <TableCell className="px-4 py-3 text-right tabular-nums text-muted-foreground">{creditsLabel(m)}</TableCell>
                    <TableCell
                      className={`px-4 py-3 text-right tabular-nums ${m.balanceDueKurus > 0 ? 'font-medium text-danger' : 'text-muted-foreground'}`}
                    >
                      {tlTRY(m.balanceDueKurus)}
                    </TableCell>
                    <TableCell className="w-32 px-4 py-3 whitespace-nowrap">
                      <MemberBadgeCell status={m.status} badges={m.badges} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Range + numbered pagination + "show all" toggle — only when the list overflows a page. */}
          {filtered.length > PAGE_SIZE ? (
            <div className="flex flex-col items-center gap-2 pt-1 sm:flex-row sm:justify-between">
              <span className="text-xs tabular-nums text-muted-foreground">
                {countsLocked
                  ? `Sayfa ${currentPage}`
                  : showAll
                    ? `${filtered.length} üye`
                    : `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, filtered.length)} / ${filtered.length}`}
              </span>
              {!showAll && pageCount > 1 ? (
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" className="min-w-9" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                    ‹
                  </Button>
                  {pageWindow(currentPage, pageCount).map((p, i) =>
                    p === 'gap' ? (
                      <span key={`gap-${i}`} className="px-1 text-xs text-muted-foreground">
                        …
                      </span>
                    ) : (
                      <Button
                        key={p}
                        variant={p === currentPage ? 'default' : 'ghost'}
                        size="sm"
                        className="min-w-9 tabular-nums"
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </Button>
                    ),
                  )}
                  <Button variant="ghost" size="sm" className="min-w-9" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>
                    ›
                  </Button>
                </div>
              ) : null}
              <Button
                variant="ghost"
                size="sm"
                className="text-primary"
                onClick={() => {
                  setShowAll((v) => !v)
                  setPage(1)
                }}
              >
                {showAll ? 'Sayfalı göster' : 'Tümünü göster'}
              </Button>
            </div>
          ) : null}
        </>
      )}

      {/* Create */}
      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent side="right" className="gap-4 overflow-y-auto p-4 sm:p-5">
          <SheetHeader className="p-0">
            <SheetTitle className="text-h1">Yeni Üye</SheetTitle>
            <SheetDescription>Zorunlu alanlar: ad soyad ve telefon.</SheetDescription>
          </SheetHeader>
          <MemberForm member={null} defaultBranchId={defaultBranchId} onDone={onFormDone} />
        </SheetContent>
      </Sheet>
    </main>
  )
}

// Quiet by default, loud only when abnormal (Doc 20 §1): a member with a healthy package is the norm
// and gets a plain caption. ONE badge, never a row of them — a list where every row shouts is a list
// where nothing does. The order below is the order of what reception should act on first.
function MemberBadgeCell({ status, badges }: { status: string; badges: MemberBadges }) {
  // An erased record is not a member state at all — it is a tombstone, and it outranks everything.
  if (status === 'deleted') return <Badge className="bg-danger/10 text-danger">{DELETED_LABEL}</Badge>
  // Money first, always: "sold and not collected" is the one thing this list may never hide, and a
  // member can owe whatever her state is.
  if (badges.inDebt) return <Badge className="bg-danger/10 text-danger">Borçlu</Badge>
  // Then the state. Duraklatılmış is not an alarm — she is not in trouble, she is un-sold — but it
  // outranks the package badges below, because "kredisi az" means nothing without a package.
  if (badges.state !== 'active') {
    return <Badge className="bg-muted text-muted-foreground">{STATE_LABEL[badges.state]}</Badge>
  }
  if (badges.frozen) return <Badge className="bg-muted text-muted-foreground">Donmuş</Badge>
  if (badges.expiring) return <Badge className="bg-warning/10 text-warning">Bitecek</Badge>
  if (badges.lowCredits) return <Badge className="bg-warning/10 text-warning">Kredi az</Badge>
  return <span className="text-xs text-muted-foreground">{STATE_LABEL.active}</span>
}
