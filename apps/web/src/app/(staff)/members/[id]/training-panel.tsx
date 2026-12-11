'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIcon,
  CameraIcon,
  DumbbellIcon,
  EyeIcon,
  EyeOffIcon,
  LayersIcon,
  Loader2Icon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
  UploadIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import { isStaleDeployment, STALE_DEPLOYMENT_MESSAGE } from '@/lib/stale-deployment'

import type { Exercise, Measurement, Program, ProgramDay, ProgramTemplate } from '@studio/core'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { NumberInput, NumericTextInput } from '@/components/ui/number-input'
import { Section } from '@/components/ui/section'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { ExerciseGuideDialog } from '@/components/exercise-guide-dialog'
import { MeasurementChart } from '@/components/training/measurement-chart'
import { domainErrorMessage } from '@/lib/domain-error'
import { saveErrorMessage } from '@/lib/stale-deployment'
import { PHOTO_ANGLE_LABEL, PROGRAM_STATUS_LABEL, PROGRAM_STATUS_TONE } from '@/lib/training-labels'
import { focusLabel, PROGRAM_FOCUSES, type ProgramFocus } from '@/lib/training/program-builder'
import { aiToPublishDays, PROGRAM_LEVELS, type ProgramLevel } from '@/lib/training/ai-program'
import { PhotoStorageUnconfiguredError, progressUploadConfigured, uploadProgressPhoto } from '@/lib/photo-upload'
import {
  addProgressPhotoAction,
  aiBuildProgramAction,
  assignTemplateAction,
  changeProgramStatusAction,
  setActiveProgramAction,
  correctMeasurementAction,
  createProgramAction,
  listExercisesAction,
  listMemberMeasurementsAction,
  removeMeasurementAction,
  listMemberPhotosAction,
  listMemberProgramsAction,
  listProgramTemplatesAction,
  memberProgramStatusAction,
  publishProgramVersionAction,
  parseMeasurementPdfAction,
  recordMeasurementAction,
  healthConsentStatusAction,
  removeProgressPhotoAction,
  mayHaveProgramAction,
  retractProgramVersionAction,
  restoreProgramVersionAction,
} from '@/server/actions/training'


const LEVEL_LABEL: Record<string, string> = { beginner: 'Başlangıç', intermediate: 'Orta', advanced: 'İleri' }

const TZ = 'Europe/Istanbul'
const dtime = (ms: number) => new Date(ms).toLocaleString('tr-TR', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' })
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ })
// A LocalDate ('2026-10-19') as the studio reads it: 19.10.2026 (owner, 2026-10-21).
const gun = (d: string) => d.split('-').reverse().join('.')

export function TrainingPanel({
  memberId,
  studioId,
  mode,
}: {
  memberId: string
  studioId: string
  mode: 'full' | 'boolean'
}) {
  if (mode === 'boolean') return <BooleanTrainingView memberId={memberId} />
  return <FullTrainingPanel memberId={memberId} studioId={studioId} />
}

// ── Reception: a boolean only — never a programme's content, never a photo (§13) ────────────────
function BooleanTrainingView({ memberId }: { memberId: string }) {
  const [status, setStatus] = useState<{ hasProgram: boolean; hasActive: boolean; hasExpired: boolean } | null>(null)

  useEffect(() => {
    memberProgramStatusAction({ memberId })
      .then(setStatus)
      // Same rule as above: a failure must not read as "still loading". Reception sees a boolean
      // only, so the honest fallback is "durum okunamadı" rather than an eternal spinner.
      .catch(() => setStatus({ hasProgram: false, hasActive: false, hasExpired: false }))
  }, [memberId])

  return (
    <Section title="Antrenman" hint="Yalnızca durum">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-4 shadow-xs">
        {status === null ? (
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" /> Yükleniyor…
          </span>
        ) : status.hasActive ? (
          <Badge className="bg-success/10 text-success">Aktif program var</Badge>
        ) : status.hasProgram ? (
          <Badge className="bg-muted text-muted-foreground">Program var (aktif değil)</Badge>
        ) : (
          <Badge className="bg-muted text-muted-foreground">Program yok</Badge>
        )}
        <span className="text-xs text-muted-foreground">
          Program içeriği, ölçümler ve fotoğraflar yalnızca eğitmen ve sahip tarafından görülebilir.
        </span>
      </div>
    </Section>
  )
}

// ── Owner / trainer: the full workspace ─────────────────────────────────────────────────────────
function FullTrainingPanel({ memberId, studioId }: { memberId: string; studioId: string }) {
  // SAĞLIK VERİSİ İZNİ (owner, 2026-12-11 — seçenek A, geçiş 30 Ocak 2027): said BEFORE anyone types a
  // measurement. The server refuses the save anyway; this spares the trainer a form that cannot be kept,
  // and during the transition warns without stopping.
  const [status, setStatus] = useState<Awaited<ReturnType<typeof healthConsentStatusAction>> | null>(null)
  useEffect(() => {
    void healthConsentStatusAction(memberId).then(setStatus, () => setStatus(null))
  }, [memberId])
  const refusal = status?.refusal ?? null
  const blocked = Boolean(refusal)
  return (
    <div className="space-y-6">
      <ProgramsSection memberId={memberId} />
      {refusal ? (
        <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
          <strong>Sağlık verisi izni yok.</strong> {domainErrorMessage(refusal)}
        </div>
      ) : status?.unverified ? (
        <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
          <strong>Sağlık izni sistemde kayıtlı değil.</strong> Üye uygulamada Profil &gt; Kişisel verilerim&apos;den izin
          verebilir ya da imzalı açık rıza formu Belgeler&apos;e yüklenebilir. <strong>30 Ocak&apos;tan sonra</strong> izni
          olmayan üyeye ölçüm girilemeyecek.
        </div>
      ) : null}
      <MeasurementsSection memberId={memberId} blocked={blocked} />
      <PhotosSection memberId={memberId} studioId={studioId} blocked={blocked} />
    </div>
  )
}

// ── Programmes ──────────────────────────────────────────────────────────────────────────────────
function ProgramsSection({ memberId }: { memberId: string }) {
  const [programs, setPrograms] = useState<readonly Program[] | null>(null)
  const [exercises, setExercises] = useState<readonly Exercise[]>([])
  const [templates, setTemplates] = useState<readonly ProgramTemplate[]>([])
  const [creating, setCreating] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  // A LOAD CAN FAIL, AND IT MUST SAY SO (2026-07-31).
  //
  // This had no catch: any rejection left `programs` at null for ever, so the section showed a
  // spinner with nothing on screen to explain it — twice in one afternoon, for two entirely
  // different reasons (a Firestore Timestamp reaching a Client Component, then a tab that predated
  // a deploy). Both times the only way to find out was to read the server logs.
  //
  // A spinner that never resolves is the worst failure state a screen can have: it looks like
  // patience is the answer, and it never is.
  const [loadError, setLoadError] = useState<string | null>(null)
  // Fitness (gym) or PT only — a pilates-only member trains in a class and what she wants tracked is
  // her measurements. The server REFUSES either way (see `assertMayHaveProgram`); hiding the buttons
  // is so reception never presses one and reads an error instead of an explanation.
  const [mayProgram, setMayProgram] = useState(true)

  const reload = useCallback(async () => {
    setLoadError(null)
    try {
      const [ps, ex, tps, may] = await Promise.all([
        listMemberProgramsAction({ memberId }),
        listExercisesAction(),
        listProgramTemplatesAction(),
        mayHaveProgramAction({ memberId }),
      ])
      setPrograms(ps)
      setExercises(ex)
      setTemplates(tps)
      setMayProgram(may)
    } catch (e) {
      setPrograms([])
      setLoadError(saveErrorMessage(e))
    }
  }, [memberId])

  useEffect(() => {
    void reload()
  }, [reload])

  const open = programs?.find((p) => p.id === openId) ?? null

  // PF-34 — active programme first, then passive (draft), then completed/archived; newest within a band.
  const STATUS_ORDER: Record<Program['status'], number> = { active: 0, draft: 1, completed: 2, archived: 3 }
  const ordered = programs
    ? [...programs].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.updatedAt - a.updatedAt)
    : null

  // Activate one programme (retiring any active sibling) or set the active one back to passive.
  async function toggleActive(programId: string, makeActive: boolean) {
    const res = makeActive
      ? await setActiveProgramAction({ memberId, programId })
      : await changeProgramStatusAction({ programId, to: 'draft' })
    if (res && 'ok' in res && !res.ok) {
      toast.error(domainErrorMessage(res.error))
      return
    }
    toast.success(makeActive ? 'Program aktif edildi.' : 'Program pasife alındı.')
    await reload()
  }

  return (
    <Section
      title="Programlar"
      hint={programs ? `${programs.length}` : ''}
      actions={
        mayProgram ? (
          <div className="flex gap-1.5">
            {templates.length > 0 ? (
              <Button size="sm" variant="secondary" onClick={() => setAssigning(true)}>
                <LayersIcon /> Şablondan Ata
              </Button>
            ) : null}
            <Button size="sm" onClick={() => setCreating(true)}>
              <PlusIcon /> Program Oluştur
            </Button>
          </div>
        ) : null
      }
    >
      {!mayProgram ? (
        <p className="rounded-lg bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          Bu üyenin fitness ya da özel ders paketi yok — antrenman programı atanamaz. Pilates üyeleri
          için <strong>ölçüm</strong> takibi yapılır.
        </p>
      ) : null}
      {loadError ? (
        <div className="rounded-xl border border-danger/40 bg-danger/10 p-4">
          <p className="text-sm text-danger">{loadError}</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="outline" onClick={() => void reload()}>Tekrar dene</Button>
            <Button size="sm" variant="outline" onClick={() => window.location.reload()}>Sayfayı yenile</Button>
          </div>
        </div>
      ) : programs === null ? (
        <Loading />
      ) : programs.length === 0 ? (
        <EmptyState
          icon={DumbbellIcon}
          title="Program yok"
          description="Bu üye için bir antrenman programı oluşturun. Program hiç silinmez; her değişiklik yeni bir sürümdür."
        />
      ) : (
        <ul className="space-y-2">
          {(ordered ?? []).map((p) => {
            const isActive = p.status === 'active'
            const canActivate = p.status === 'draft' || p.status === 'completed' // archived is terminal
            return (
              <li key={p.id}>
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 shadow-xs transition-colors ${
                    isActive ? 'border-primary/50 bg-primary-soft/20' : 'border-border bg-card'
                  }`}
                >
                  <button type="button" onClick={() => setOpenId(p.id)} className="flex min-w-0 flex-1 items-center text-left">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{p.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.currentVersion > 0 ? `v${p.currentVersion} · ${p.versions.length} sürüm` : 'Henüz sürüm yayınlanmadı'}
                      </p>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge className={PROGRAM_STATUS_TONE[p.status]}>{PROGRAM_STATUS_LABEL[p.status]}</Badge>
                    {isActive ? (
                      <Button size="sm" variant="outline" onClick={() => void toggleActive(p.id, false)}>
                        Pasife Al
                      </Button>
                    ) : canActivate ? (
                      <Button size="sm" variant="secondary" onClick={() => void toggleActive(p.id, true)}>
                        Aktif Yap
                      </Button>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {creating ? (
        <CreateProgramDialog
          memberId={memberId}
          exercises={exercises}
          onClose={() => setCreating(false)}
          onCreated={async (id) => {
            setCreating(false)
            await reload()
            setOpenId(id)
          }}
        />
      ) : null}

      {assigning ? (
        <AssignTemplateDialog
          memberId={memberId}
          templates={templates}
          onClose={() => setAssigning(false)}
          onAssigned={async (id) => {
            setAssigning(false)
            await reload()
            setOpenId(id)
          }}
        />
      ) : null}

      {open ? (
        <ProgramDetailSheet
          program={open}
          exercises={exercises}
          onClose={() => setOpenId(null)}
          onChanged={reload}
        />
      ) : null}
    </Section>
  )
}

function AssignTemplateDialog({
  memberId,
  templates,
  onClose,
  onAssigned,
}: {
  memberId: string
  templates: readonly ProgramTemplate[]
  onClose: () => void
  onAssigned: (programId: string) => void
}) {
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '')
  const [busy, setBusy] = useState(false)
  const chosen = templates.find((t) => t.id === templateId) ?? null

  async function submit() {
    if (!templateId) return
    setBusy(true)
    try {
      const r = await assignTemplateAction({ templateId, memberId })
      if (r && 'ok' in r && !r.ok) return void toast.error(domainErrorMessage(r.error))
      toast.success('Program şablondan oluşturuldu.')
      if (r && 'ok' in r && r.ok) onAssigned(r.value.id)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Şablondan program ata</DialogTitle>
          <DialogDescription>Bir program şablonu seçin — üye için o programı yeni bir program olarak oluşturur. Sonra üyeye özel düzenleyebilirsiniz.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Select value={templateId} onValueChange={(v) => setTemplateId(v ?? '')}>
            <SelectTrigger>
              <SelectValue placeholder="Şablon seç" />
            </SelectTrigger>
            <SelectContent>
              {templates.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name} · {LEVEL_LABEL[t.level] ?? t.level}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {chosen ? (
            <p className="text-xs text-muted-foreground">
              {chosen.days.length} gün · {chosen.days.reduce((n, d) => n + d.exercises.length, 0)} hareket
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Vazgeç
          </Button>
          <Button onClick={() => void submit()} disabled={busy || !templateId}>
            {busy ? <Loader2Icon className="size-4 animate-spin" /> : null} Ata
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// PF-35b — create a programme manually OR with the AI designer: give a name, a day count, a level and
// what to emphasise (focus chips + free text), and the AI drafts a multi-day programme from OUR pool.
// The trainer REVIEWS and edits it (add/remove/adjust) and on accept it is published, made the member's
// single active programme, and she is notified. No member PII reaches the model; it only arranges our
// pool and can never invent an exercise. AI key absent/failed → a deterministic pool builder fills in.
interface ReviewExercise {
  exerciseId: string
  nameTr: string
  sets: number
  reps: string
  restSeconds: number
  note: string
}
interface ReviewDay {
  name: string
  exercises: ReviewExercise[]
}

function CreateProgramDialog({
  memberId,
  exercises,
  onClose,
  onCreated,
}: {
  memberId: string
  exercises: readonly Exercise[]
  onClose: () => void
  onCreated: (programId: string) => void
}) {
  const [title, setTitle] = useState('')
  const [days, setDays] = useState(3)
  const [level, setLevel] = useState<ProgramLevel>('beginner')
  const [focuses, setFocuses] = useState<Set<ProgramFocus>>(new Set())
  const [goal, setGoal] = useState('')
  const [review, setReview] = useState<ReviewDay[] | null>(null)
  const [source, setSource] = useState<'ai' | 'fallback'>('ai')
  const [busy, setBusy] = useState(false)

  const active = useMemo(() => exercises.filter((e) => e.active), [exercises])
  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.nameTr ?? 'Egzersiz'

  function toggleFocus(f: ProgramFocus) {
    setFocuses((cur) => {
      const next = new Set(cur)
      if (next.has(f)) next.delete(f)
      else next.add(f)
      return next
    })
  }

  // Manual: create an empty programme and open the builder (the original flow).
  async function createEmpty() {
    if (title.trim().length === 0) return void toast.error('Program adı zorunludur.')
    setBusy(true)
    try {
      const res = await createProgramAction({ memberId, title: title.trim() })
      if (res.ok) onCreated(res.value.id)
      else toast.error(domainErrorMessage(res.error))
    } catch {
      toast.error('İşlem tamamlanamadı.')
    }
    setBusy(false)
  }

  // AI: ask the designer for a draft, then show it for review + editing before committing.
  async function propose() {
    setBusy(true)
    try {
      const goalText = [[...focuses].map(focusLabel).join(', '), goal.trim()].filter(Boolean).join(' — ')
      const res = await aiBuildProgramAction({ goal: goalText, level, days, focuses: [...focuses] })
      if (res.days.length === 0) {
        toast.error('Havuzdan uygun hareket bulunamadı. Önce egzersiz kütüphanesini doldurun ya da elle oluşturun.')
        setBusy(false)
        return
      }
      setSource(res.source)
      if (!title.trim() && res.title) setTitle(res.title)
      setReview(res.days.map((d) => ({ name: d.name, exercises: d.exercises.map((e): ReviewExercise => ({ ...e })) })))
    } catch {
      toast.error('Öneri alınamadı.')
    }
    setBusy(false)
  }

  // ── review editing ──
  const mutateDay = (di: number, fn: (d: ReviewDay) => ReviewDay) => setReview((ds) => (ds ? ds.map((d, i) => (i === di ? fn(d) : d)) : ds))
  const setEx = (di: number, ei: number, patch: Partial<ReviewExercise>) =>
    mutateDay(di, (d) => ({ ...d, exercises: d.exercises.map((x, j) => (j === ei ? { ...x, ...patch } : x)) }))
  const removeEx = (di: number, ei: number) => mutateDay(di, (d) => ({ ...d, exercises: d.exercises.filter((_, j) => j !== ei) }))
  const addEx = (di: number, exerciseId: string) =>
    mutateDay(di, (d) => ({ ...d, exercises: [...d.exercises, { exerciseId, nameTr: nameOf(exerciseId), sets: 3, reps: '12', restSeconds: 60, note: '' }] }))

  // Accept: create → publish the (edited) draft → make it the single active programme → notify member.
  async function accept() {
    if (!review) return
    const publishDays = aiToPublishDays(review)
    if (publishDays.length === 0) return void toast.error('En az bir güne en az bir hareket ekleyin.')
    setBusy(true)
    try {
      const created = await createProgramAction({ memberId, title: title.trim() || 'Program' })
      if (!created.ok) {
        toast.error(domainErrorMessage(created.error))
        setBusy(false)
        return
      }
      const programId = created.value.id
      const pub = await publishProgramVersionAction({ programId, days: publishDays, note: source === 'ai' ? 'AI önerisi' : 'Havuzdan öneri' })
      if (pub && 'ok' in pub && !pub.ok) {
        toast.error(domainErrorMessage(pub.error))
        setBusy(false)
        return
      }
      await setActiveProgramAction({ memberId, programId })
      toast.success('Program oluşturuldu, aktif edildi ve üyeye bildirildi.')
      onCreated(programId)
    } catch {
      toast.error('İşlem tamamlanamadı.')
    }
    setBusy(false)
  }

  return (
    <Dialog open onOpenChange={(o) => (o ? null : onClose())}>
      <DialogContent className="max-h-[88vh] overflow-y-auto">
        {review === null ? (
          <>
            <DialogHeader>
              <DialogTitle>Program Oluştur</DialogTitle>
              <DialogDescription>AI ile üyeye özel bir program yazdırın ya da boş oluşturup elle girin.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Program adı (ör. Başlangıç)" />

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">Kaç günlük?</span>
                  <Select value={String(days)} onValueChange={(v) => v && setDays(Number(v))}>
                    <SelectTrigger className="h-9">
                      <SelectValue>{(v: unknown) => `${v} gün`}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {n} gün
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">Seviye</span>
                  <Select value={level} onValueChange={(v) => v && setLevel(v as ProgramLevel)}>
                    <SelectTrigger className="h-9">
                      <SelectValue>{(v: unknown) => PROGRAM_LEVELS.find((l) => l.id === v)?.label ?? 'Seviye'}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {PROGRAM_LEVELS.map((l) => (
                        <SelectItem key={l.id} value={l.id}>
                          {l.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Ne ağırlıklı olsun?</p>
                <div className="flex flex-wrap gap-2">
                  {PROGRAM_FOCUSES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleFocus(f.id)}
                      className={`min-h-9 rounded-full border px-3 text-xs transition-colors ${
                        focuses.has(f.id) ? 'border-primary bg-primary-soft font-medium text-primary' : 'border-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <Textarea
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  rows={2}
                  placeholder="İstediğin gibi tarif et (ör. kilo verme + kalça-bacak ağırlıklı; dizini zorlamasın)"
                />
                <p className="text-xs text-muted-foreground">
                  AI, stüdyonun egzersiz havuzundan seçerek program yazar; onaylamadan önce görür, düzenler, sonra atarsın.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={onClose} disabled={busy}>
                Vazgeç
              </Button>
              <Button variant="secondary" onClick={() => void createEmpty()} disabled={busy}>
                Boş Oluştur
              </Button>
              <Button onClick={() => void propose()} disabled={busy}>
                {busy ? <Loader2Icon className="animate-spin" /> : <SparklesIcon className="size-3.5" />} AI ile Öner
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Program Önerisi — Gözden Geçir</DialogTitle>
              <DialogDescription>
                {source === 'ai' ? 'AI havuzdan bir program yazdı.' : 'AI şu an devrede değil; havuzdan bir öneri hazırlandı.'} Düzenleyip
                kabul edince aktif olur ve üyeye bildirilir.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              {review.map((day, di) => (
                <div key={di} className="space-y-2 rounded-xl border border-border bg-card p-3 shadow-xs">
                  <div className="flex items-center gap-2">
                    <Input value={day.name} onChange={(e) => mutateDay(di, (d) => ({ ...d, name: e.target.value }))} placeholder={`Gün ${di + 1}`} className="h-8" />
                    {review.length > 1 ? (
                      <Button variant="ghost" size="sm" onClick={() => setReview((ds) => (ds ? ds.filter((_, i) => i !== di) : ds))}>
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    ) : null}
                  </div>

                  {day.exercises.map((ex, ei) => (
                    <div key={ei} className="space-y-2 rounded-lg bg-muted/40 p-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-foreground">{ex.nameTr}</span>
                        <Button variant="ghost" size="sm" onClick={() => removeEx(di, ei)}>
                          <Trash2Icon className="size-3.5" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <NumField label="Set" value={ex.sets} onChange={(n) => setEx(di, ei, { sets: n })} />
                        <TextField label="Tekrar" value={ex.reps} onChange={(v) => setEx(di, ei, { reps: v })} />
                        <NumField label="Dinlenme (sn)" value={ex.restSeconds} onChange={(n) => setEx(di, ei, { restSeconds: n })} />
                      </div>
                    </div>
                  ))}

                  {active.length > 0 ? (
                    <Select value="" onValueChange={(v) => v && addEx(di, v)}>
                      <SelectTrigger className="h-8">
                        <SelectValue>{() => '+ Egzersiz ekle'}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {active.map((e) => (
                          <SelectItem key={e.id} value={e.id}>
                            {e.nameTr}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null}
                </div>
              ))}

              <Button variant="outline" size="sm" onClick={() => setReview((ds) => [...(ds ?? []), { name: `Gün ${(ds?.length ?? 0) + 1}`, exercises: [] }])}>
                <PlusIcon className="size-3.5" /> Gün Ekle
              </Button>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setReview(null)} disabled={busy}>
                Geri
              </Button>
              <Button onClick={() => void accept()} disabled={busy}>
                {busy ? <Loader2Icon className="animate-spin" /> : null} Kabul Et ve Aktif Yap
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

const STATUSES: readonly Program['status'][] = ['draft', 'active', 'completed', 'archived']

function ProgramDetailSheet({
  program,
  exercises,
  onClose,
  onChanged,
}: {
  program: Program
  exercises: readonly Exercise[]
  onClose: () => void
  onChanged: () => Promise<void>
}) {
  const [building, setBuilding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [guide, setGuide] = useState<Exercise | null>(null)
  // Geri çekme akışı: hangi sürüm ve neden. Sebep ZORUNLU — domain de reddediyor (`reason_required`),
  // ekran da: bir yıl sonra "bu neden kalktı" sorusunun tek cevabı o alandır.
  const [retracting, setRetracting] = useState<number | null>(null)
  const [retractReason, setRetractReason] = useState('')
  const [retractBusy, setRetractBusy] = useState(false)
  const yayindaki = program.versions.filter((v) => !v.retracted)
  const yayindakiSurumSayisi = yayindaki.length
  const cekilenSayisi = program.versions.length - yayindakiSurumSayisi

  async function retract() {
    if (retracting === null || retractReason.trim().length === 0) return
    setRetractBusy(true)
    try {
      const r = await retractProgramVersionAction({ programId: program.id, version: retracting, reason: retractReason.trim() })
      if (r.ok) {
        toast.success(`v${retracting} geri çekildi.`)
        setRetracting(null)
        setRetractReason('')
        onChanged()
      } else {
        toast.error(domainErrorMessage(r.error))
      }
    } catch (e) {
      toast.error(isStaleDeployment(e) ? STALE_DEPLOYMENT_MESSAGE : 'Geri çekilemedi.')
    }
    setRetractBusy(false)
  }

  async function restore(version: number) {
    try {
      const r = await restoreProgramVersionAction({ programId: program.id, version })
      if (r.ok) {
        toast.success(`v${version} yayına alındı.`)
        onChanged()
      } else {
        toast.error(domainErrorMessage(r.error))
      }
    } catch (e) {
      toast.error(isStaleDeployment(e) ? STALE_DEPLOYMENT_MESSAGE : 'Yayına alınamadı.')
    }
  }
  const latest = program.versions[program.versions.length - 1] ?? null

  async function setStatus(to: Program['status']) {
    setBusy(true)
    const res = await changeProgramStatusAction({ programId: program.id, to })
    setBusy(false)
    if (res.ok) {
      toast.success('Durum güncellendi.')
      await onChanged()
    } else {
      toast.error(domainErrorMessage(res.error))
    }
  }

  return (
    <Sheet open onOpenChange={(o) => (o ? null : onClose())}>
      <SheetContent side="right" className="w-full gap-4 overflow-y-auto p-4 sm:max-w-xl sm:p-5">
        <SheetHeader className="p-0">
          <SheetTitle className="text-h1">{program.title}</SheetTitle>
          <SheetDescription>
            {program.currentVersion > 0 ? `Güncel sürüm v${program.currentVersion}` : 'Henüz sürüm yok'}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-wide text-muted-foreground">Durum</span>
          <Select value={program.status} onValueChange={(v) => v && program.status !== v && void setStatus(v as Program['status'])}>
            <SelectTrigger className="h-8 w-40" disabled={busy}>
              <SelectValue>{(v: unknown) => PROGRAM_STATUS_LABEL[v as Program['status']] ?? 'Durum'}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {PROGRAM_STATUS_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" className="ml-auto" onClick={() => setBuilding(true)} disabled={program.status === 'archived'}>
            <PlusIcon className="size-3.5" /> Yeni Sürüm
          </Button>
        </div>

        {/* Version history, newest first — every version read-only (§4/§6). */}
        <div className="space-y-3">
          {program.versions.length === 0 ? (
            <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
              Bu programın henüz bir sürümü yok. "Yeni Sürüm" ile ilk günleri ve egzersizleri ekleyin.
            </p>
          ) : (
            [...program.versions]
              // GERİ ÇEKİLENLER LİSTEDE GÖRÜNMEZ (owner onayı, 2026-09-03) — ekranda sonuç silmeyle
              // aynıdır. Kaç tanesinin çekildiği listenin ALTINDA yazıyor: iz bırakmadan kaybolan bir
              // sürüm, gitmeyen sürümün tersten aynı yalanıdır, ve geri almanın tek kapısı o satır.
              .filter((v) => !v.retracted)
              .sort((a, b) => b.version - a.version)
              .map((v) => (
                <div key={v.version} className="rounded-xl border border-border bg-card p-3 shadow-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">
                      v{v.version}
                      {v.version === program.currentVersion ? (
                        <Badge className="ml-2 bg-success/10 text-success">Güncel</Badge>
                      ) : null}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">yayınlandı {dtime(v.publishedAt)}</span>
                      {/* Son yayındaki sürüm geri çekilemez — domain de reddediyor
                          (`program_last_version`). Düğme orada hiç ÇIKMIYOR: basılıp reddedilen bir
                          düğme, olmayan bir düğmeden kötüdür. */}
                      {yayindakiSurumSayisi > 1 ? (
                        <Button variant="ghost" size="sm" onClick={() => setRetracting(v.version)}>
                          Geri çek
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {v.note ? <p className="mt-1 text-xs text-muted-foreground">{v.note}</p> : null}
                  <div className="mt-2 space-y-2">
                    {v.days.map((day) => (
                      <div key={day.order} className="rounded-lg bg-muted/40 p-2">
                        <p className="text-xs font-medium text-foreground">{day.name}</p>
                        <ul className="mt-1 space-y-0.5">
                          {day.exercises.map((ex) => {
                            const lib = exercises.find((e) => e.id === ex.exerciseId)
                            return (
                              <li key={ex.order} className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                                {lib ? (
                                  <button
                                    type="button"
                                    onClick={() => setGuide(lib)}
                                    title="Hareket rehberi"
                                    className="truncate text-left text-foreground hover:text-primary hover:underline"
                                  >
                                    {ex.nameTr}
                                  </button>
                                ) : (
                                  <span className="truncate text-foreground">{ex.nameTr}</span>
                                )}
                                <span className="shrink-0 tabular-nums">
                                  {ex.sets}×{ex.reps}
                                  {ex.restSeconds ? ` · ${ex.restSeconds}sn` : ''}
                                </span>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ))
          )}
          {/* İZ BIRAKMADAN KAYBOLMAZ. Kaç sürümün geri çekildiği burada yazıyor, ve geri almanın tek
              kapısı bu satır — geri çekmenin silme YERİNE seçilmesinin sebebi de buydu. */}
          {cekilenSayisi > 0 ? (
            <div className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
              {cekilenSayisi} sürüm geri çekildi.
              <div className="mt-1.5 space-y-1">
                {program.versions
                  .filter((v) => v.retracted)
                  .sort((a, b) => b.version - a.version)
                  .map((v) => (
                    <div key={v.version} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-medium text-foreground">v{v.version}</span>
                      <span className="truncate">{v.retracted?.reason}</span>
                      <button type="button" className="underline hover:text-primary" onClick={() => void restore(v.version)}>
                        yayına al
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          ) : null}
        </div>

        {building ? (
          <ProgramBuilderSheet
            programId={program.id}
            exercises={exercises}
            seed={latest?.days ?? null}
            nextVersion={program.currentVersion + 1}
            onClose={() => setBuilding(false)}
            onPublished={async () => {
              setBuilding(false)
              await onChanged()
            }}
          />
        ) : null}
        {guide ? <ExerciseGuideDialog exercise={guide} onClose={() => setGuide(null)} /> : null}

        {/* GERİ ÇEKME — sebep zorunlu, ve neyin olacağı önceden yazıyor. Güncel sürüm çekiliyorsa
            devralanı SÖYLÜYOR: "hangi programı görecek" sorusunu kullanıcının tahmin etmesi
            gereken bir düğme, basılmadan önce cevaplanmayan bir sorudur. */}
        {retracting !== null ? (
          <Dialog open onOpenChange={(o) => !o && (setRetracting(null), setRetractReason(''))}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>v{retracting} sürümünü geri çek</DialogTitle>
                <DialogDescription>
                  Sürüm listeden kalkar ve üye görmez. Silinmez — sebebiyle kayıtta kalır ve istersen yayına geri alabilirsin.
                  {retracting === program.currentVersion ? (
                    <>
                      {' '}
                      Bu GÜNCEL sürüm: geri çekilince{' '}
                      <strong>
                        v{Math.max(...yayindaki.filter((v) => v.version !== retracting).map((v) => v.version))}
                      </strong>{' '}
                      güncel olur ve üye onu görür.
                    </>
                  ) : null}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Sebep</label>
                <Input
                  autoFocus
                  value={retractReason}
                  onChange={(e) => setRetractReason(e.target.value)}
                  placeholder="ör. yanlışlıkla iki kez yayınlandı"
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => { setRetracting(null); setRetractReason('') }}>
                  Vazgeç
                </Button>
                <Button onClick={() => void retract()} disabled={retractBusy || retractReason.trim().length === 0}>
                  {retractBusy ? <Loader2Icon className="animate-spin" /> : null} Geri çek
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

// ── The program builder — draft days & exercises, publish a new version ─────────────────────────
interface DraftExercise {
  exerciseId: string
  sets: number
  reps: string
  restSeconds: number
  tempo: string
  note: string
  alternativeExerciseId: string | null
}
interface DraftDay {
  name: string
  exercises: DraftExercise[]
}

/**
 * Load a published version into the editor.
 *
 * `?? ''` on every text field, and it is not defensive noise. A stored programme may hold `null`
 * where the editor's type says `string` — older rows, and anything the AI builder wrote without a
 * tempo or a note. The editor then handed that null to `.trim()` on publish and the click died
 * silently: the crash happened while BUILDING the payload, outside the try, so no toast, no error,
 * nothing. A trainer pressed "Yayınla" and the panel simply did not answer.
 *
 * Coerced here, at the boundary where stored data becomes editor state, rather than at each of the
 * eight places that later read it.
 */
function seedDays(seed: readonly ProgramDay[] | null): DraftDay[] {
  if (!seed || seed.length === 0) return [{ name: 'Gün 1', exercises: [] }]
  return seed.map((d) => ({
    name: d.name ?? '',
    exercises: d.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      sets: e.sets ?? 0,
      reps: e.reps ?? '',
      restSeconds: e.restSeconds ?? 0,
      tempo: e.tempo ?? '',
      note: e.note ?? '',
      alternativeExerciseId: e.alternativeExerciseId ?? null,
    })),
  }))
}

function ProgramBuilderSheet({
  programId,
  exercises,
  seed,
  nextVersion,
  onClose,
  onPublished,
}: {
  programId: string
  exercises: readonly Exercise[]
  seed: readonly ProgramDay[] | null
  nextVersion: number
  onClose: () => void
  onPublished: () => Promise<void>
}) {
  const [days, setDays] = useState<DraftDay[]>(() => seedDays(seed))
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const active = useMemo(() => exercises.filter((e) => e.active), [exercises])
  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.nameTr ?? 'Egzersiz'

  const mutateDay = (di: number, fn: (d: DraftDay) => DraftDay) =>
    setDays((ds) => ds.map((d, i) => (i === di ? fn(d) : d)))

  function addExercise(di: number, exerciseId: string) {
    mutateDay(di, (d) => ({
      ...d,
      exercises: [...d.exercises, { exerciseId, sets: 3, reps: '12', restSeconds: 60, tempo: '', note: '', alternativeExerciseId: null }],
    }))
  }

  async function publish() {
    // Inside the try, deliberately. This block used to sit outside it, so a bad field killed the
    // click with no toast and no clue — the worst possible failure for a button somebody is
    // pressing for the third time.
    setBusy(true)
    try {
      await publishInner()
    } catch (e) {
      // "TEKRAR DENE" ÇALIŞMAYAN TEK DURUM (owner, 2026-09-03). Işıl v2'yi yayınlamaya çalıştı ve
      // "Yayınlanamadı." gördü; oysa panelin yeni sürümü dağıtılmıştı ve onun sekmesi eskiydi
      // (log: `POST …?tab=training → 404`). Doğru tavsiye "yenile"ydi, ekran ona bunu söylemedi —
      // ve o cümleyle basıp durmak, kaybedilen tek şeyin zaman olduğu bir döngüdür.
      toast.error(isStaleDeployment(e) ? STALE_DEPLOYMENT_MESSAGE : 'Yayınlanamadı.')
    }
    setBusy(false)
  }

  async function publishInner() {
    const payloadDays = days
      .map((d, i) => ({
        order: i + 1,
        name: d.name.trim() || `Gün ${i + 1}`,
        exercises: d.exercises.map((e, j) => ({
          exerciseId: e.exerciseId,
          order: j + 1,
          sets: e.sets,
          reps: e.reps.trim() || '1',
          restSeconds: e.restSeconds,
          tempo: e.tempo.trim(),
          note: e.note.trim(),
          alternativeExerciseId: e.alternativeExerciseId,
        })),
      }))
      .filter((d) => d.exercises.length > 0)

    if (payloadDays.length === 0) {
      toast.error('En az bir güne en az bir egzersiz ekleyin.')
      return
    }
    const res = await publishProgramVersionAction({ programId, days: payloadDays, note: note.trim() })
    if (res.ok) {
      toast.success(`v${nextVersion} yayınlandı.`)
      await onPublished()
    } else {
      toast.error(domainErrorMessage(res.error))
    }
  }

  return (
    <Sheet open onOpenChange={(o) => (o ? null : onClose())}>
      <SheetContent side="right" className="w-full gap-4 overflow-y-auto p-4 sm:max-w-2xl sm:p-5">
        <SheetHeader className="p-0">
          <SheetTitle className="text-h1">Yeni Sürüm — v{nextVersion}</SheetTitle>
          <SheetDescription>
            Günleri ve egzersizleri düzenleyin. Yayınlanınca kütüphanedeki egzersizlerin o anki hali programa kopyalanır.
          </SheetDescription>
        </SheetHeader>

        {active.length === 0 ? (
          <p className="rounded-lg bg-warning/10 p-3 text-sm text-warning">
            Kütüphanede aktif egzersiz yok. Önce Antrenman → Egzersiz Kütüphanesi'nden egzersiz ekleyin.
          </p>
        ) : null}

        <div className="space-y-4">
          {days.map((day, di) => (
            <div key={di} className="space-y-2 rounded-xl border border-border bg-card p-3 shadow-xs">
              <div className="flex items-center gap-2">
                <Input
                  value={day.name}
                  onChange={(e) => mutateDay(di, (d) => ({ ...d, name: e.target.value }))}
                  placeholder={`Gün ${di + 1}`}
                  className="h-8"
                />
                {days.length > 1 ? (
                  <Button variant="ghost" size="sm" onClick={() => setDays((ds) => ds.filter((_, i) => i !== di))}>
                    <Trash2Icon className="size-3.5" />
                  </Button>
                ) : null}
              </div>

              {day.exercises.map((ex, ei) => (
                <div key={ei} className="space-y-2 rounded-lg bg-muted/40 p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground">{nameOf(ex.exerciseId)}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => mutateDay(di, (d) => ({ ...d, exercises: d.exercises.filter((_, j) => j !== ei) }))}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <NumField
                      label="Set"
                      value={ex.sets}
                      onChange={(n) => mutateDay(di, (d) => ({ ...d, exercises: d.exercises.map((x, j) => (j === ei ? { ...x, sets: n } : x)) }))}
                    />
                    <TextField
                      label="Tekrar"
                      value={ex.reps}
                      onChange={(v) => mutateDay(di, (d) => ({ ...d, exercises: d.exercises.map((x, j) => (j === ei ? { ...x, reps: v } : x)) }))}
                    />
                    <NumField
                      label="Dinlenme (sn)"
                      value={ex.restSeconds}
                      onChange={(n) => mutateDay(di, (d) => ({ ...d, exercises: d.exercises.map((x, j) => (j === ei ? { ...x, restSeconds: n } : x)) }))}
                    />
                    <TextField
                      label="Tempo"
                      value={ex.tempo}
                      onChange={(v) => mutateDay(di, (d) => ({ ...d, exercises: d.exercises.map((x, j) => (j === ei ? { ...x, tempo: v } : x)) }))}
                    />
                  </div>
                  <Input
                    value={ex.note}
                    onChange={(e) => mutateDay(di, (d) => ({ ...d, exercises: d.exercises.map((x, j) => (j === ei ? { ...x, note: e.target.value } : x)) }))}
                    placeholder="Not (opsiyonel)"
                    className="h-8"
                  />
                </div>
              ))}

              {active.length > 0 ? (
                <Select value="" onValueChange={(v) => v && addExercise(di, v)}>
                  <SelectTrigger className="h-8">
                    <SelectValue>{() => '+ Egzersiz ekle'}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {active.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.nameTr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
            </div>
          ))}

          <Button variant="outline" size="sm" onClick={() => setDays((ds) => [...ds, { name: `Gün ${ds.length + 1}`, exercises: [] }])}>
            <PlusIcon className="size-3.5" /> Gün Ekle
          </Button>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs uppercase tracking-wide text-muted-foreground">Sürüm notu (opsiyonel)</span>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Bu sürümde ne değişti?" />
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Vazgeç
          </Button>
          <Button onClick={() => void publish()} disabled={busy}>
            {busy ? <Loader2Icon className="animate-spin" /> : null} v{nextVersion} Yayınla
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

// ── Measurements ────────────────────────────────────────────────────────────────────────────────
function MeasurementsSection({ memberId, blocked = false }: { memberId: string; blocked?: boolean }) {
  const [rows, setRows] = useState<readonly Measurement[] | null>(null)
  const [recording, setRecording] = useState(false)
  const [correcting, setCorrecting] = useState<Measurement | null>(null)
  // SİLME (owner, 2026-10-21): *"ölçümleri yanlış olmuş, silmek istedik ama silme yoktu."*
  const [removing, setRemoving] = useState<Measurement | null>(null)
  const [removeReason, setRemoveReason] = useState<'wrong_entry' | 'wrong_member' | 'duplicate'>('wrong_entry')
  const [removeBusy, setRemoveBusy] = useState(false)

  const reload = useCallback(async () => {
    setRows(await listMemberMeasurementsAction({ memberId }))
  }, [memberId])

  useEffect(() => {
    void reload()
  }, [reload])

  const ordered = useMemo(() => (rows ? [...rows].sort((a, b) => b.takenOn.localeCompare(a.takenOn)) : []), [rows])

  return (
    <Section
      title="Ölçümler"
      hint={rows ? `${rows.length}` : ''}
      actions={
        <Button size="sm" disabled={blocked} onClick={() => setRecording(true)}>
          <PlusIcon /> Ölçüm Ekle
        </Button>
      }
    >
      {rows === null ? (
        <Loading />
      ) : rows.length === 0 ? (
        <EmptyState icon={ActivityIcon} title="Ölçüm yok" description="Kilo, yağ oranı ve çevre ölçülerini zamanla takip edin." />
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
            <MeasurementChart measurements={rows} />
          </div>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            {ordered.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {gun(m.takenOn)}
                    {m.correctedFrom ? <Badge className="ml-2 bg-warning/10 text-warning">Düzeltme</Badge> : null}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {/* The three the trainer looks for first — kilograms, because that is what the
                        member can act on. BMI stays as a fallback for the older readings that have it
                        and none of the new fields. */}
                    {[
                      m.weightKg != null ? `${m.weightKg} kg` : null,
                      m.fatKg != null ? `Yağ ${m.fatKg} kg` : m.fatPercent != null ? `Yağ %${m.fatPercent}` : null,
                      m.muscleKg != null ? `Kas ${m.muscleKg} kg` : m.musclePercent != null ? `Kas %${m.musclePercent}` : null,
                      m.fatKg == null && m.muscleKg == null && m.bmi != null ? `BMI ${m.bmi}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Detay yok'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center">
                  <Button variant="ghost" size="sm" onClick={() => setCorrecting(m)}>
                    Düzelt
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`${gun(m.takenOn)} ölçümünü sil`}
                    onClick={() => {
                      setRemoveReason('wrong_entry')
                      setRemoving(m)
                    }}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Dialog open={removing !== null} onOpenChange={(o) => (!o && !removeBusy ? setRemoving(null) : undefined)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Ölçümü sil</DialogTitle>
            <DialogDescription>
              {removing ? gun(removing.takenOn) : ''} tarihli ölçüm kalıcı olarak silinir; grafikten ve üyenin uygulamasından kalkar. Silindiği
              kayıt altına alınır.
            </DialogDescription>
          </DialogHeader>
          <div>
            <label className="mb-1 block text-sm font-medium">Neden?</label>
            <Select value={removeReason} onValueChange={(v) => setRemoveReason(v as typeof removeReason)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="wrong_entry">Yanlış girildi</SelectItem>
                <SelectItem value="wrong_member">Başka üyenin ölçümü</SelectItem>
                <SelectItem value="duplicate">Aynı ölçüm iki kez girildi</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemoving(null)} disabled={removeBusy}>
              Vazgeç
            </Button>
            <Button
              variant="destructive"
              disabled={removeBusy}
              onClick={async () => {
                if (!removing) return
                setRemoveBusy(true)
                try {
                  const r = await removeMeasurementAction({ memberId, measurementId: removing.id, reason: removeReason })
                  if (!r.ok) {
                    toast.error(domainErrorMessage(r.error))
                    return
                  }
                  toast.success('Ölçüm silindi.')
                  setRemoving(null)
                  await reload()
                } catch (e) {
                  toast.error(saveErrorMessage(e))
                } finally {
                  setRemoveBusy(false)
                }
              }}
            >
              {removeBusy ? <Loader2Icon className="animate-spin" /> : <Trash2Icon />} Sil
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {recording ? (
        <MeasurementDialog
          memberId={memberId}
          correct={null}
          onClose={() => setRecording(false)}
          onSaved={async () => {
            setRecording(false)
            await reload()
          }}
        />
      ) : null}
      {correcting ? (
        <MeasurementDialog
          memberId={memberId}
          correct={correcting}
          onClose={() => setCorrecting(null)}
          onSaved={async () => {
            setCorrecting(null)
            await reload()
          }}
        />
      ) : null}
    </Section>
  )
}

// WHAT THE STUDIO'S SCALE ACTUALLY PRINTS (owner, 2026-08-05).
//
// The form used to ask for a set nobody had in front of them — Su %, BMI, BMR, Viseral yağ — while
// the Tanita printout on the desk reports each component in BOTH kilograms and percent. Reception was
// translating a report into a different vocabulary at the moment of data entry, which is where numbers
// get put in the wrong box.
//
// The order below is the printout's order, so she copies straight down the page.
//
// Weight is kept although the owner's list did not name it: "ideal kilo" means nothing without the
// actual kilo beside it, and every existing reading has one. The fields he dropped — BMI, BMR,
// visceral — are gone from the FORM but not from the record: 56 of the 57 readings taken so far carry
// them, and deleting the fields would orphan that history.
type MetricKey =
  | 'weightKg' | 'idealWeightKg'
  | 'leanMassKg' | 'leanMassPercent'
  | 'muscleKg' | 'musclePercent'
  | 'waterKg' | 'waterPercent'
  | 'fatKg' | 'fatPercent'

const METRIC_ROWS: readonly { label: string; kg: MetricKey; pct?: MetricKey }[] = [
  { label: 'Kilo', kg: 'weightKg' },
  { label: 'İdeal kilo', kg: 'idealWeightKg' },
  { label: 'Yağsız kütle', kg: 'leanMassKg', pct: 'leanMassPercent' },
  { label: 'Kas', kg: 'muscleKg', pct: 'musclePercent' },
  { label: 'Sıvı', kg: 'waterKg', pct: 'waterPercent' },
  { label: 'Yağ', kg: 'fatKg', pct: 'fatPercent' },
]
const METRIC_KEYS: readonly MetricKey[] = METRIC_ROWS.flatMap((r) => (r.pct ? [r.kg, r.pct] : [r.kg]))

interface CircRow {
  key: string
  value: string
}

function MeasurementDialog({
  memberId,
  correct,
  onClose,
  onSaved,
}: {
  memberId: string
  correct: Measurement | null
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const [takenOn, setTakenOn] = useState(correct?.takenOn ?? today())
  const [metrics, setMetrics] = useState<Record<string, string>>(() => {
    const seed: Record<string, string> = {}
    if (correct) for (const k of METRIC_KEYS) if (correct[k] != null) seed[k] = String(correct[k])
    return seed
  })
  const [circ, setCirc] = useState<CircRow[]>(() =>
    correct ? Object.entries(correct.circumferences).map(([key, value]) => ({ key, value: String(value) })) : [],
  )
  const [note, setNote] = useState(correct?.note ?? '')
  const [busy, setBusy] = useState(false)
  // Not asked for on the form, but if the printout prints them they are kept — dropping a number the
  // scale already measured buys nothing.
  const [hidden, setHidden] = useState<{ bmi: number | null; bmr: number | null; visceralFat: number | null }>({
    bmi: correct?.bmi ?? null,
    bmr: correct?.bmr ?? null,
    visceralFat: correct?.visceralFat ?? null,
  })
  const [reading, setReading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  // Which fields the LAST read put there. A second PDF is almost always the first one picked by
  // mistake, so its values replace that read outright rather than layering over its leftovers — but
  // anything typed by hand is not in this set and survives (owner, 2026-08-05: "yeni ölçümlerde eski
  // pdfi tutmaya gerek yok").
  const [pdfKeys, setPdfKeys] = useState<readonly MetricKey[]>([])
  // Bumped on every read and on cancel. A read only applies its answer if the token it started with
  // is still current, which is what makes İptal instant: the request may still be in flight, but its
  // result is ignored and the form is left exactly as she left it.
  const readToken = useRef(0)

  function cancelRead() {
    readToken.current += 1
    setReading(false)
    if (fileRef.current) fileRef.current.value = ''
    toast('PDF okuma iptal edildi. Alanlar olduğu gibi kaldı.')
  }

  // The scale's PDF as the data source: read it, fill the fields, and let the person holding the sheet
  // check them. Nothing is saved here and the PDF is not stored anywhere.
  async function readPdf(file: File) {
    const token = readToken.current + 1
    readToken.current = token
    setReading(true)
    try {
      const buf = await file.arrayBuffer()
      let bin = ''
      const bytes = new Uint8Array(buf)
      for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192))
      const res = await parseMeasurementPdfAction({ memberId, base64: btoa(bin) })
      if (readToken.current !== token) return // cancelled, or a newer read started — apply nothing
      if (!res.ok) {
        toast.error(
          res.reason === 'too_large'
            ? 'PDF çok büyük (en fazla 6 MB).'
            : 'PDF okunamadı (yalnız tartının PERFECTO çıktısı okunur). Değerleri elle girebilirsiniz.',
        )
        return
      }
      const m = res.value.metrics
      const filledKeys = METRIC_KEYS.filter((k) => m[k] != null)
      setMetrics((prev) => {
        const next = { ...prev }
        for (const k of pdfKeys) delete next[k] // the previous PDF's values go, hand-typed ones stay
        for (const k of filledKeys) next[k] = String(m[k])
        return next
      })
      setPdfKeys(filledKeys)
      // Same rule for the three the form does not draw: this PDF's values, or the reading being
      // corrected — never a leftover from a PDF that turned out to be the wrong file.
      setHidden({
        bmi: m.bmi ?? correct?.bmi ?? null,
        bmr: m.bmr ?? correct?.bmr ?? null,
        visceralFat: m.visceralFat ?? correct?.visceralFat ?? null,
      })
      // The sheet prints a waist measurement, and Çevre ölçüleri was sitting empty next to it. An
      // existing "Bel" row is updated rather than duplicated; a region she typed herself is left alone.
      if (res.value.waistCm != null) {
        const cm = String(res.value.waistCm)
        setCirc((c) =>
          c.some((r) => r.key.trim().toLocaleLowerCase('tr') === 'bel')
            ? c.map((r) => (r.key.trim().toLocaleLowerCase('tr') === 'bel' ? { ...r, value: cm } : r))
            : [...c, { key: 'Bel', value: cm }],
        )
      }
      if (res.value.takenOn) setTakenOn(res.value.takenOn)
      const total = filledKeys.length + (res.value.waistCm != null ? 1 : 0)
      toast.success(`${total} alan PDF'ten dolduruldu. Kaydetmeden önce kontrol edin.`)
    } catch {
      if (readToken.current === token) toast.error('PDF okunamadı. Değerleri elle girebilirsiniz.')
    } finally {
      if (readToken.current === token) setReading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const num = (s: string | undefined): number | null => {
    if (s == null || s.trim() === '') return null
    const n = Number(s)
    return Number.isFinite(n) ? n : null
  }

  async function submit() {
    if (correct && note.trim().length === 0) {
      toast.error('Düzeltme için not zorunludur.')
      return
    }
    const circumferences: Record<string, number> = {}
    for (const r of circ) {
      const n = num(r.value)
      if (r.key.trim() && n != null) circumferences[r.key.trim()] = n
    }
    const base = {
      memberId,
      takenOn,
      weightKg: num(metrics.weightKg),
      idealWeightKg: num(metrics.idealWeightKg),
      leanMassKg: num(metrics.leanMassKg),
      leanMassPercent: num(metrics.leanMassPercent),
      muscleKg: num(metrics.muscleKg),
      musclePercent: num(metrics.musclePercent),
      waterKg: num(metrics.waterKg),
      waterPercent: num(metrics.waterPercent),
      fatKg: num(metrics.fatKg),
      fatPercent: num(metrics.fatPercent),
      // Not on the form any more, but a CORRECTION must not silently erase what the original reading
      // carried, and a PDF that prints them should not have them thrown away.
      bmi: hidden.bmi,
      bmr: hidden.bmr,
      visceralFat: hidden.visceralFat,
      circumferences,
      note: note.trim(),
    }
    setBusy(true)
    try {
      const res = correct
        ? await correctMeasurementAction({ ...base, correctedFrom: correct.id })
        : await recordMeasurementAction(base)
      if (res.ok) {
        toast.success(correct ? 'Ölçüm düzeltildi.' : 'Ölçüm kaydedildi.')
        await onSaved()
      } else {
        toast.error(domainErrorMessage(res.error))
      }
    } catch {
      toast.error('İşlem tamamlanamadı.')
    }
    setBusy(false)
  }

  return (
    <Dialog open onOpenChange={(o) => (o ? null : onClose())}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{correct ? 'Ölçümü Düzelt' : 'Ölçüm Ekle'}</DialogTitle>
          <DialogDescription>
            {correct
              ? 'Düzeltme eski kaydı silmez; yeni bir kayıt olarak eklenir ve öncekine bağlanır.'
              : 'Yalnızca girdiğiniz alanlar kaydedilir. Değerler üyeye özeldir ve olay kaydına girmez.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* The printout is the data source: read it, then check what it filled in. Typing stays
              available for the day the scale's printer is out of paper. Read on our server, no AI (OR-134). */}
          <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3">
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void readPdf(f)
              }}
            />
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">Tartı çıktısından oku</p>
                <p className="text-xs text-muted-foreground">
                  PDF&apos;i yükleyin, alanlar dolsun. Kaydetmeden önce kontrol edin — PDF saklanmaz.
                </p>
              </div>
              {reading ? (
                // She may have picked the wrong file. İptal stops the wait immediately and touches nothing on the form.
                <div className="flex shrink-0 items-center gap-2">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2Icon className="size-3.5 animate-spin" /> Okunuyor…
                  </span>
                  <Button variant="ghost" size="sm" onClick={cancelRead}>
                    İptal
                  </Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={busy}>
                  <UploadIcon className="size-3.5" /> {pdfKeys.length > 0 ? 'Başka PDF' : 'PDF seç'}
                </Button>
              )}
            </div>
          </div>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs uppercase tracking-wide text-muted-foreground">Tarih</span>
            <Input type="date" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} />
          </label>

          {/* kg and % side by side, one row per component — the shape of the printout she is holding. */}
          <div className="space-y-2">
            {METRIC_ROWS.map((r) => (
              <div key={r.kg} className="grid grid-cols-[7rem_1fr_1fr] items-center gap-2">
                <span className="text-sm text-foreground">{r.label}</span>
                <NumericTextInput
                  decimal
                  placeholder="kg"
                  aria-label={`${r.label} kg`}
                  value={metrics[r.kg] ?? ''}
                  onValueChange={(v) => setMetrics((m) => ({ ...m, [r.kg]: v }))}
                />
                {r.pct ? (
                  <NumericTextInput
                    decimal
                    placeholder="%"
                    aria-label={`${r.label} yüzde`}
                    value={metrics[r.pct] ?? ''}
                    onValueChange={(v) => setMetrics((m) => ({ ...m, [r.pct!]: v }))}
                  />
                ) : (
                  <span />
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Çevre ölçüleri (cm)</p>
            {circ.map((r, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  value={r.key}
                  onChange={(e) => setCirc((c) => c.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))}
                  placeholder="Bölge (ör. Bel)"
                  className="h-9"
                />
                <NumericTextInput
                  decimal
                  value={r.value}
                  onValueChange={(v) => setCirc((c) => c.map((x, j) => (j === i ? { ...x, value: v } : x)))}
                  placeholder="cm"
                  className="h-9 w-24"
                />
                <Button variant="ghost" size="sm" onClick={() => setCirc((c) => c.filter((_, j) => j !== i))}>
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setCirc((c) => [...c, { key: '', value: '' }])}>
              <PlusIcon className="size-3.5" /> Bölge ekle
            </Button>
          </div>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs uppercase tracking-wide text-muted-foreground">
              Not {correct ? '(zorunlu)' : '(opsiyonel)'}
            </span>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Vazgeç
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            {busy ? <Loader2Icon className="animate-spin" /> : null} Kaydet
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Progress photos ─────────────────────────────────────────────────────────────────────────────
interface PhotoRow {
  id: string
  takenOn: string
  angle: 'front' | 'side' | 'back'
  note: string
  memberVisible: boolean
  url: string | null
}

function PhotosSection({ memberId, studioId, blocked = false }: { memberId: string; studioId: string; blocked?: boolean }) {
  const [rows, setRows] = useState<readonly PhotoRow[] | null>(null)
  const [filter, setFilter] = useState<'all' | 'front' | 'side' | 'back'>('all')
  const [uploading, setUploading] = useState(false)

  const reload = useCallback(async () => {
    setRows((await listMemberPhotosAction({ memberId })) as PhotoRow[])
  }, [memberId])

  useEffect(() => {
    void reload()
  }, [reload])

  const shown = (rows ?? []).filter((p) => filter === 'all' || p.angle === filter)

  return (
    <Section
      title="Fotoğraflar"
      hint={rows ? `${rows.length}` : ''}
      actions={
        <Button size="sm" disabled={blocked} onClick={() => setUploading(true)}>
          <UploadIcon /> Fotoğraf Ekle
        </Button>
      }
    >
      {rows === null ? (
        <Loading />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={CameraIcon}
          title="Fotoğraf yok"
          description="İlerleme fotoğrafları özel alanda saklanır; bağlantı kısa ömürlüdür ve asla herkese açık olmaz."
        />
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'front', 'side', 'back'] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setFilter(a)}
                className={`min-h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                  filter === a
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted'
                }`}
              >
                {a === 'all' ? 'Tümü' : PHOTO_ANGLE_LABEL[a]}
              </button>
            ))}
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {shown.map((p) => (
              <PhotoCard key={p.id} p={p} onChanged={reload} />
            ))}
          </ul>
        </div>
      )}

      {uploading ? (
        <PhotoUploadDialog
          memberId={memberId}
          studioId={studioId}
          onClose={() => setUploading(false)}
          onUploaded={async () => {
            setUploading(false)
            await reload()
          }}
        />
      ) : null}
    </Section>
  )
}

function PhotoCard({ p, onChanged }: { p: PhotoRow; onChanged: () => Promise<void> }) {
  const [removing, setRemoving] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  async function remove() {
    if (reason.trim().length === 0) {
      toast.error('Silme sebebi zorunludur.')
      return
    }
    setBusy(true)
    const res = await removeProgressPhotoAction({ photoId: p.id, reason: reason.trim() })
    setBusy(false)
    if (res.ok) {
      toast.success('Fotoğraf kaldırıldı.')
      setRemoving(false)
      await onChanged()
    } else {
      toast.error(domainErrorMessage(res.error))
    }
  }

  return (
    <li className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="relative aspect-square bg-muted">
        {p.url ? (
          <img src={p.url} alt={`${PHOTO_ANGLE_LABEL[p.angle]} — ${gun(p.takenOn)}`} className="size-full object-cover" />
        ) : (
          <div className="grid size-full place-items-center text-xs text-muted-foreground">önizleme yok</div>
        )}
        <span className="absolute left-1.5 top-1.5">
          <Badge className="bg-background/85 text-foreground">{PHOTO_ANGLE_LABEL[p.angle]}</Badge>
        </span>
        <span className="absolute right-1.5 top-1.5">
          {p.memberVisible ? (
            <Badge className="gap-1 bg-success/15 text-success">
              <EyeIcon className="size-3" /> Üye
            </Badge>
          ) : (
            <Badge className="gap-1 bg-muted text-muted-foreground">
              <EyeOffIcon className="size-3" /> Gizli
            </Badge>
          )}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 p-2">
        <span className="truncate text-xs text-muted-foreground">{gun(p.takenOn)}</span>
        <Button variant="ghost" size="sm" className="text-danger" onClick={() => setRemoving(true)}>
          <Trash2Icon className="size-3.5" />
        </Button>
      </div>

      <Dialog open={removing} onOpenChange={(o) => (o ? null : setRemoving(false))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Fotoğrafı kaldır?</DialogTitle>
            <DialogDescription>Kayıt denetim için tutulur. Sebep zorunludur.</DialogDescription>
          </DialogHeader>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Sebep" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemoving(false)} disabled={busy}>
              Vazgeç
            </Button>
            <Button variant="destructive" onClick={() => void remove()} disabled={busy}>
              {busy ? <Loader2Icon className="animate-spin" /> : null} Kaldır
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  )
}

function PhotoUploadDialog({
  memberId,
  studioId,
  onClose,
  onUploaded,
}: {
  memberId: string
  studioId: string
  onClose: () => void
  onUploaded: () => Promise<void>
}) {
  const [file, setFile] = useState<File | null>(null)
  const [angle, setAngle] = useState<'front' | 'side' | 'back'>('front')
  const [takenOn, setTakenOn] = useState(today())
  const [note, setNote] = useState('')
  const [memberVisible, setMemberVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const configured = progressUploadConfigured()

  async function submit() {
    if (!file) {
      toast.error('Bir fotoğraf seçin.')
      return
    }
    setBusy(true)
    try {
      const storagePath = await uploadProgressPhoto({ studioId, memberId, file })
      const res = await addProgressPhotoAction({ memberId, takenOn, angle, storagePath, note: note.trim(), memberVisible })
      if (res.ok) {
        toast.success('Fotoğraf eklendi.')
        await onUploaded()
      } else {
        toast.error(domainErrorMessage(res.error))
      }
    } catch (e) {
      if (e instanceof PhotoStorageUnconfiguredError) {
        toast.error('Fotoğraf yükleme yapılandırılmamış.')
      } else {
        toast.error('Yükleme başarısız.')
      }
    }
    setBusy(false)
  }

  return (
    <Dialog open onOpenChange={(o) => (o ? null : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Fotoğraf Ekle</DialogTitle>
          <DialogDescription>Fotoğraf özel alana yüklenir; üyeye göstermeyi siz seçersiniz.</DialogDescription>
        </DialogHeader>

        {!configured ? (
          <p className="rounded-lg bg-warning/10 p-3 text-sm text-warning">
            Fotoğraf yükleme bu ortamda yapılandırılmamış (Storage bucket tanımlı değil).
          </p>
        ) : null}

        <div className="space-y-3">
          <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} disabled={!configured} />
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-xs text-muted-foreground">Açı</span>
              <Select value={angle} onValueChange={(v) => v && setAngle(v as 'front' | 'side' | 'back')}>
                <SelectTrigger className="h-9">
                  <SelectValue>{(v: unknown) => PHOTO_ANGLE_LABEL[v as 'front' | 'side' | 'back'] ?? 'Açı'}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(['front', 'side', 'back'] as const).map((a) => (
                    <SelectItem key={a} value={a}>
                      {PHOTO_ANGLE_LABEL[a]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-xs text-muted-foreground">Tarih</span>
              <Input type="date" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} />
            </label>
          </div>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Not (opsiyonel)" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={memberVisible} onChange={(e) => setMemberVisible(e.target.checked)} className="size-4" />
            Üye kendi portalından görebilsin
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Vazgeç
          </Button>
          <Button onClick={() => void submit()} disabled={busy || !configured}>
            {busy ? <Loader2Icon className="animate-spin" /> : null} Yükle
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── shared ──────────────────────────────────────────────────────────────────────────────────────
function Loading() {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2Icon className="size-4 animate-spin" /> Yükleniyor…
    </div>
  )
}

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="flex flex-col gap-0.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <NumberInput
        value={value}
        onValueChange={onChange}
        className="h-8"
      />
    </label>
  )
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-0.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Input value={value} onChange={(e) => onChange(e.target.value)} className="h-8" />
    </label>
  )
}
