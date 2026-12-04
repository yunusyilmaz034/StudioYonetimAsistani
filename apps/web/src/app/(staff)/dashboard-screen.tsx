'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ActivityIcon, AlertTriangleIcon, BarChart3Icon, CalendarIcon, ClipboardCheckIcon, DoorOpenIcon, LockIcon, LockOpenIcon, UsersIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PageHeader } from '@/components/ui/page-header'
import { canSee } from '@/lib/permissions'
import type { PrincipalRole } from '@studio/core'
import { Section } from '@/components/ui/section'
import { ActivityRow } from '@/components/activity/activity-row'
import { WIDGETS, WIDGET_ICON } from '@/lib/widgets/registry'
import type { OwnerDashboard } from '@/server/owner-dashboard'
import type { AdvisorItem } from '@/server/advisor-query'
import type { TodayOps } from '@/server/today-ops'

import { ChurnPulse } from './churn-pulse'
import { DailyChecklist } from './daily-checklist'
import { PendingOnlineSales } from './pending-online-sales'
import { LogoutButton } from './logout-button'
import { ReportPinGate } from './reports/pin-gate'
import { lockDeskAction } from '@/server/actions/report-pin'
import type { StudioOpenView } from '@/server/studio-open'
import { StudioOpenBadge } from './studio-open-badge'

// The dashboard renders the REGISTRY. It does not know what a widget contains — which is what makes
// a widget addable, reorderable, and (v1.30) readable by the AI Studio Manager through the same
// `present()` the human reads here.
//
// "Normal is quiet, abnormal is loud" (Doc 20): a widget whose `present().needsAttention` is true
// is pulled to the top and outlined. Everything else recedes.

export function DashboardScreen({
  data,
  todayOps,
  advisorItems,
  snoozedCount = 0,
  eksikListeler = [],
  role,
  roleLabel,
  lockedWidgets = [],
  deskPinDefault = false,
  deskOpen = false,
  studioOpen = null,
}: {
  /** Turnike sinyalinden açık/kapalı (owner, 2026-12-04). `null`: alınamadı, rozet çizilmez. */
  studioOpen?: StudioOpenView | null
  /** Resepsiyon Special şu an açık mı — "Kilitle" düğmesi bunu gösterir (owner, 2026-12-02). */
  deskOpen?: boolean
  data: OwnerDashboard
  /** Resepsiyon Special kapalıyken kilitli kutular. Sayıları sunucuda zaten sıfırlanmış geliyor. */
  lockedWidgets?: readonly string[]
  deskPinDefault?: boolean
  todayOps: TodayOps
  advisorItems: readonly AdvisorItem[]
  /** Tikleneli bir hafta olmamış, bu yüzden listede olmayan iş sayısı. Sıfırsa hiç yazılmaz. */
  snoozedCount?: number
  /** Alınamayan ek listeler. Boş liste ile 'liste gelmedi' aynı şey değildir; ekran ayırıyor. */
  eksikListeler?: readonly string[]
  role: PrincipalRole
  roleLabel: string
}) {
  // A widget's drill-down lives under `/insights/…`, which is gated as `/analytics` (it exports the
  // studio's data to CSV, and bulk export is the owner's alone). Everything else a widget links to is
  // an ordinary operational screen.
  const canOpen = (href: string): boolean =>
    href.startsWith('/insights') ? canSee(role, '/analytics') : true

  const [pinOpen, setPinOpen] = useState(false)
  const presented = WIDGETS.map((w) => ({ w, p: w.present(data) }))
  const metrics = presented.filter((x) => x.w.kind === 'metric')
  // PF-41 — a list with nothing in it does not earn a card. Six cards, three of them saying "there
  // is no such thing", is a screen that reports the ABSENCE of work as if it were work. A widget
  // whose exportable table has no rows is empty by its own definition, so nothing new is invented
  // here; widgets without a table keep showing, since we cannot know.
  const lists = presented.filter(
    (x) => x.w.kind === 'list' && (x.w.table === null || x.w.table(data).rows.length > 0),
  )

  return (
    <main className="mx-auto max-w-6xl space-y-7 p-4 pb-10 sm:p-6 lg:p-8">
      <PageHeader
        title="Genel Görünüm"
        description={roleLabel}
        actions={
          <>
            {/* Drawn only for the roles that may follow it. A link that bounces the person who clicks
                it back to where she started is a broken promise, and reception met it on her own
                dashboard (Alpha Review). */}
            {canSee(role, '/analytics') ? (
              <Button variant="outline" render={<Link href="/analytics" />}>
                <BarChart3Icon />
                <span className="hidden sm:inline">Analiz</span>
              </Button>
            ) : null}
            {/* The live feed used to sit OPEN at the bottom of the dashboard and made it look busy
                (owner, 2026-07-17). It moves here: a button that opens the last ten on hover, and
                whose click — and "Tümü" — go to the full page. */}
            {canSee(role, '/activity') ? <LiveFeedMenu feed={data.feed} /> : null}
            <LogoutButton />
          </>
        }
      />

      {/* "Bugün" — reception's one-glance operational summary. What is on today, what still needs
          marking, who is waiting, which rooms have a note. Every number read from live state. */}
      <TodayStrip ops={todayOps} />

      {/* The projector is the dashboard's only silent failure mode: a number that is simply late.
          A wrong number must be LOUD. */}
      {data.projectionLagsBehind ? (
        <p className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/5 px-3 py-2 text-sm text-warning">
          <AlertTriangleIcon className="size-4 shrink-0" />
          Günün sayıları gecikiyor — hareket akışı güncel, sayaçlar henüz değil.
        </p>
      ) : null}

      {/* Somebody paid on the public page and has nothing yet. Above the checklist deliberately: it
          is the only item here where the studio already holds the money. Renders nothing when the
          list is empty, which is almost always. */}
      <PendingOnlineSales />

      {/* What needs a decision TODAY — the dashboard's focal point. An AI-prioritised, checkable list
          built from the same signals the widgets below expose (advisor items); it declutters the "where
          do I look?" problem. Falls back to the deterministic order when the AI key isn't set. */}
      {eksikListeler.length > 0 ? (
        <p className="rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-sm text-warning" role="alert">
          Şu bölümler alınamadı: {eksikListeler.join(', ')}. Listede eksik olabilir — sayfayı yenileyin.
        </p>
      ) : null}
      <DailyChecklist items={advisorItems} snoozedCount={snoozedCount} />

      {/* Phase 2 — the churn signal made visible: who has an active package but stopped coming. */}
      <ChurnPulse distribution={data.activityDistribution} dormant={data.dormant} />

      {/* PF-41 — "Bugün" was eight tiles, six of them zero on a normal morning. A zero is not news,
          and a tile is the loudest thing this screen can spend on one. Same widgets, same order,
          same links: one dense row instead. A widget that WANTS attention still says so — it keeps
          its outline and moves nothing else. */}
      {/* Kilit simgesi (owner, 2026-12-02): "bir yere kilit simgesi koy, kilit açtıktan sonra kapat diyince
          kapatsın". Kapalıyken şifreyi sorar; açıkken 15 dakikayı beklemeden kilitler. */}
      <Section
        title="Bugün"
        // Açık/kapalı rozeti BAŞLIKTA, kutu satırında değil (owner, 2026-12-04): satırın başına girince
        // bütün kutular bir sıra kaydı ve masa "Kasa"nın yerinde "Bugünkü satış"ı tıklamaya başladı.
        // Kutuların yeri kas hafızasıdır — yeni bir şey eklemek onları yerinden oynatmamalı.
        actions={
          <div className="flex items-center gap-2">
          {studioOpen ? <StudioOpenBadge initial={studioOpen} /> : null}
          {deskOpen ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void lockDeskAction().then(() => window.location.reload())}
              title="Şifreli bilgileri yeniden gizle"
            >
              <LockOpenIcon /> Kilitle
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setPinOpen(true)} title="Resepsiyon Special ile aç">
              <LockIcon /> Kilidi aç
            </Button>
          )}
          </div>
        }
      >
        <div className="flex flex-wrap gap-2">
          {metrics.map(({ w, p }) => {
            const Icon = WIDGET_ICON[w.id]
            // Kilitli kutu sıfır YAZMAZ — "0 ₺" ile "gösterilmiyor" aynı şey değil. Tıklamak şifreyi sorar.
            if (lockedWidgets.includes(w.id)) {
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setPinOpen(true)}
                  className="flex min-w-[9.5rem] flex-1 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-left transition-colors hover:border-primary/40 hover:bg-primary-soft/20"
                >
                  {Icon ? <Icon className="size-3.5 shrink-0 text-muted-foreground" /> : null}
                  <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{w.title}</span>
                  <span className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
                    <LockIcon className="size-3.5" /> Şifreli
                  </span>
                </button>
              )
            }
            return (
              <Link
                key={w.id}
                href={w.href(data)}
                title={p.headline}
                className={`flex min-w-[9.5rem] flex-1 items-center gap-2 rounded-lg border bg-card px-3 py-2 transition-colors hover:border-primary/40 hover:bg-primary-soft/20 ${
                  p.needsAttention ? 'border-warning/40' : 'border-border'
                }`}
              >
                {Icon ? <Icon className="size-3.5 shrink-0 text-muted-foreground" /> : null}
                <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{w.title}</span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{w.render(data)}</span>
              </Link>
            )
          })}
        </div>
      </Section>
      {pinOpen ? (
        <Dialog open onOpenChange={(o) => !o && setPinOpen(false)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader className="sr-only">
              <DialogTitle>Resepsiyon Special</DialogTitle>
              <DialogDescription>Devam etmek için şifreyi girin.</DialogDescription>
            </DialogHeader>
            <ReportPinGate kind="desk" varsayilan={deskPinDefault} title="Resepsiyon Special" onUnlocked={() => window.location.reload()} />
          </DialogContent>
        </Dialog>
      ) : null}

      <Section title="İzlenecekler">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {lists.map(({ w, p }) => (
            <article
              key={w.id}
              className={`space-y-2 rounded-xl border bg-card p-3 shadow-sm ${
                p.needsAttention ? 'border-warning/40' : 'border-border'
              }`}
            >
              {/* The heading is the door: a list widget opens its own full, exportable list. The
                  rows below stay clickable in their own right (each goes to the member). */}
              {/* The drill-down (`/insights/…`) is gated as ANALYSIS and reception may not open it.
                  She still sees the widget and its rows — she simply is not offered a door that would
                  throw her back here. */}
              <div className="flex items-baseline justify-between gap-2">
                {canOpen(w.href(data)) ? (
                  <>
                    <Link
                      href={w.href(data)}
                      className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {w.title}
                    </Link>
                    <Link
                      href={w.href(data)}
                      className="shrink-0 text-xs text-muted-foreground hover:text-primary"
                    >
                      Tümü
                    </Link>
                  </>
                ) : (
                  <span className="text-sm font-semibold text-foreground">{w.title}</span>
                )}
              </div>
              {w.render(data)}
            </article>
          ))}
        </div>
      </Section>

    </main>
  )
}

// The live feed, moved off the dashboard body into a hover menu next to "Analiz" (owner, 2026-07-17):
// the last ten movements open on hover, the button and "Tümü" both go to the full page. The gap
// between the trigger and the panel is padding INSIDE the hover group, so the mouse can cross it
// without the menu closing. It is a desktop affordance — on touch the button is a plain link to
// `/activity`, which is the same door.
function LiveFeedMenu({ feed }: { feed: OwnerDashboard['feed'] }) {
  const recent = feed.slice(0, 10)
  return (
    <div className="group relative">
      <Button variant="outline" render={<Link href="/activity" />}>
        <ActivityIcon />
        <span className="hidden sm:inline">Canlı akış</span>
      </Button>
      <div className="invisible absolute right-0 z-40 w-[22rem] max-w-[calc(100vw-2rem)] pt-2 opacity-0 transition-opacity duration-100 group-hover:visible group-hover:opacity-100">
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-lg">
          <p className="border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Son hareketler
          </p>
          <div className="max-h-[26rem] divide-y divide-border overflow-y-auto">
            {recent.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">Bugün henüz hareket yok.</p>
            ) : (
              recent.map((e) => <ActivityRow key={e.eventId} event={e} showDate={false} />)
            )}
          </div>
          <Link
            href="/activity"
            className="block border-t border-border px-3 py-2 text-center text-sm font-medium text-primary hover:bg-primary-soft/20"
          >
            Tümü →
          </Link>
        </div>
      </div>
    </div>
  )
}

// The "Bugün" strip: quiet facts on the left (how much is on, how full), loud items on the right —
// each shown ONLY when it is non-zero, because a "0 katılım bekliyor" chip is noise that trains the
// eye to skip the row where a real number will one day appear.
function TodayStrip({ ops }: { ops: TodayOps }) {
  const pct = ops.capacity > 0 ? Math.round((ops.booked / ops.capacity) * 100) : 0
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-border bg-card p-4 shadow-sm">
      <span className="flex items-center gap-2 text-sm">
        <CalendarIcon className="size-4 text-muted-foreground" />
        <span className="font-semibold tabular-nums text-foreground">{ops.sessionCount}</span>
        <span className="text-muted-foreground">seans bugün</span>
      </span>
      <span className="flex items-center gap-2 text-sm">
        <UsersIcon className="size-4 text-muted-foreground" />
        <span className="font-semibold tabular-nums text-foreground">
          {ops.booked}/{ops.capacity}
        </span>
        <span className="text-muted-foreground">dolu · %{pct}</span>
      </span>

      <span className="ml-auto flex flex-wrap items-center gap-2">
        {ops.pendingAttendance > 0 ? (
          <Link href="/attendance">
            <Badge className="gap-1 bg-warning/10 text-warning hover:bg-warning/20">
              <ClipboardCheckIcon className="size-3.5" />
              {ops.pendingAttendance} ders katılım bekliyor
            </Badge>
          </Link>
        ) : null}
        {ops.waiting > 0 ? (
          <Badge className="gap-1 bg-warning/10 text-warning">
            <UsersIcon className="size-3.5" />
            {ops.waiting} kişi bekleme listesinde
          </Badge>
        ) : null}
        {ops.activeRoomNotes > 0 ? (
          <Badge className="gap-1 bg-warning/10 text-warning">
            <DoorOpenIcon className="size-3.5" />
            {ops.activeRoomNotes} salon notu aktif
          </Badge>
        ) : null}
      </span>
    </section>
  )
}
