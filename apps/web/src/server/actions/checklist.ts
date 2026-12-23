'use server'

import { FirestoreCrmRepository } from '@studio/core'
import { FieldValue } from 'firebase-admin/firestore'
import { z } from 'zod'

import { FirestoreMemberRepository, systemClock, updateMember, type MemberId } from '@studio/core'

import { requireTenantContext } from '../auth'
import { followUpDoc, listFollowUps, type FollowUpEntry, type FollowUpKind } from '../follow-ups'
import { adminDb } from '../firebase-admin'
import { narrateChecklist, type DailyChecklist } from '../ai/anthropic'
import { loadAiSettings } from './ai-settings'
import type { AdvisorItem } from '../advisor-query'
import { logInteractionAction, loseLeadAction } from './crm'
import {
  LEAD_FOLLOW_UP_LABEL,
  REMINDER_OPTIONS,
  reminderAt,
  type LeadFollowUp,
  type LeadFollowUpStatus,
  type LeadOutcome,
  type ReminderOption,
} from '@/lib/lead-visibility'
import { leadOutcomesDoc, LeadOutcomeListSchema, loadLeadOutcomes } from '../lead-outcomes'
import { appendLeadNote, convDisplayName } from '../lead-notes'
import type { TickedItem } from '../checklist-snooze'

// The dashboard (owner + reception) asks the AI to turn today's deterministic advisor items into a warm,
// prioritised checklist. Returns null when the AI key isn't configured or the call fails — the client
// then keeps showing the deterministic list. The items are the studio's OWN signals, passed from the
// server-rendered dashboard; the narrator tokenises names out before any model call.
const OPS = ['owner', 'receptionist', 'platform_admin'] as const

// The AI narration is regenerated at fixed studio times only (owner: 10:00, 14:00, 19:00 TRT — three
// times a day is enough) — NOT on every dashboard open — so cost is capped at ~3 calls/day. Within a
// slot the cached narration is served; the client keeps the underlying list fresh (drops resolved
// items, appends new ones) so mid-slot staleness never misleads the desk.
const SLOTS = [10, 14, 19]
function currentSlotKey(nowMs: number): string {
  const trt = new Date(nowMs + 3 * 3_600_000) // TRT = UTC+3, no DST
  const hour = trt.getUTCHours()
  let slot: number | null = null
  for (const s of SLOTS) if (hour >= s) slot = s
  if (slot === null) {
    // Before the first slot of the day → carry the previous day's last slot.
    const prev = new Date(nowMs + 3 * 3_600_000 - 86_400_000)
    return `${prev.toISOString().slice(0, 10)}:19`
  }
  return `${trt.toISOString().slice(0, 10)}:${slot}`
}

export async function narrateChecklistAction(items: readonly AdvisorItem[]): Promise<DailyChecklist | null> {
  const ctx = await requireTenantContext(OPS)
  if (items.length === 0) return null

  const slot = currentSlotKey(Date.now())
  const ref = adminDb().doc(`studios/${ctx.studioId}/settings/aiChecklist`)
  const snap = await ref.get()
  const cached = snap.data() as { slot?: string; checklist?: DailyChecklist | null; failedAt?: number } | undefined
  if (cached?.slot === slot && cached.checklist) return cached.checklist // same slot → no new AI call
  // A FAILURE is remembered too (2026-11-04). Only successes were cached, so when the model kept timing
  // out every single home-screen load asked it again — 60 timeouts in a day, each one a 12 s wait.
  // After a failure the deterministic list stands for 20 minutes before the AI is asked again.
  if (cached?.slot === slot && cached.failedAt && Date.now() - cached.failedAt < 20 * 60_000) return null

  const ai = await loadAiSettings(ctx.studioId) // the studio's tone, set in Ayarlar → AI
  const result = await narrateChecklist(items, 'stüdyonuz', ai?.tone)
  try {
    await ref.set(result ? { slot, checklist: result, at: Date.now(), failedAt: null } : { slot, checklist: null, failedAt: Date.now() }, { merge: true })
  } catch {
    /* cache write is best-effort — a failure just means we regenerate next load */
  }
  return result
}

// ── KİM HANGİ İŞİ KAPATTI (owner, 2026-08-05) ───────────────────────────────────────────────
//
// The ticks used to live in `localStorage`, which made them a private note on one machine:
// reception ticked at the desk and the owner's phone showed nothing done. *"Kim ne iş kapattı,
// bunların bilgisi tutulsun."* So they move to the studio, with a name and a time on each one.
//
// ONE DOCUMENT PER DAY (`checklistDone/{yyyy-mm-dd}`), a map of itemId → who/when. One read to
// open the dashboard, one write per tick, no index, and un-ticking simply removes the key.
//
// **This is NOT an event.** Ticking a checklist line is a working note, not something that happened
// to the business — no credit moves, no state changes, nothing downstream reads it. Putting it in
// the append-only log would dilute the one place that is supposed to mean "this occurred". It is
// kept deliberately outside, and it is disposable: losing it costs a day's tick marks, nothing more.
export interface ChecklistDoneEntry {
  readonly itemId: string
  readonly byName: string
  readonly at: number
  /**
   * Tikle birlikte bırakılan kısa not — "aradım açmadı", "aradım gelecek" (owner, 2026-09-04).
   *
   * Bu, notun KALICI kaydı DEĞİLDİR. Lead için gerçek kayıt bir `Interaction`dır (kind `call`,
   * outcome `no_answer`/`callback`/`reached`) ve Satış Hunisi'nde durur. Buradaki kopya yalnızca
   * BUGÜNÜN ekranı için: satır listede kalırken yanında ne yazdığı görünsün. Tik kaydı zaten
   * atılabilir sayılıyor ("kaybı bir günlük tik işaretine mal olur"), ve bu not da onunla gider.
   */
  readonly note?: string
}

const doneDoc = (studioId: string, dayKey: string) =>
  adminDb().collection('studios').doc(studioId).collection('checklistDone').doc(dayKey)

export async function getChecklistDoneAction(dayKey: string): Promise<readonly ChecklistDoneEntry[]> {
  const ctx = await requireTenantContext(OPS)
  const snap = await doneDoc(ctx.studioId as string, dayKey).get()
  const map = (snap.data()?.items ?? {}) as Record<string, { byName?: string; at?: number; note?: string }>
  return Object.entries(map).map(([itemId, v]) => ({
    itemId,
    byName: v.byName ?? '—',
    at: Number(v.at ?? 0),
    ...(v.note ? { note: String(v.note) } : {}),
  }))
}

export async function setChecklistDoneAction(input: {
  dayKey: string
  /** Tiklenen işler. `kind` soğuma için gerekli: bir telefon görüşmesi ertesi gün geri gelmez. */
  items: readonly TickedItem[]
  done: boolean
  /** Tikle birlikte bırakılan not (owner, 2026-09-04). Yalnızca bugünün ekranı için. */
  note?: string
}): Promise<readonly ChecklistDoneEntry[]> {
  const ctx = await requireTenantContext(OPS)
  const ref = doneDoc(ctx.studioId as string, input.dayKey)
  // The desk's own name, so the row can say WHO closed it. The session claims carry no name, so the
  // staff record is read — one extra read on an action that fires a handful of times a day. A tick
  // with no name is still better than a tick with a wrong one, hence the id fallback.
  const uid = ctx.actor.id as string
  const staff = await adminDb().collection('studios').doc(ctx.studioId as string).collection('staff').doc(uid).get()
  const byName = (staff.data()?.displayName as string | undefined)?.trim() || uid
  const now = Date.now()

  // A merge write: two people ticking different lines at the same moment must not overwrite each
  // other, which a whole-document set would do.
  const patch: Record<string, unknown> = {}
  for (const it of input.items) {
    patch[`items.${it.id}`] = input.done
      ? {
          byName,
          at: now,
          // Başlık tikle birlikte donar: satır yarın yeniden kurulamaz, ama not raporu "hangi işti"
          // sorusuna cevap vermek zorunda.
          ...(it.title?.trim() ? { title: it.title.trim().slice(0, 160) } : {}),
          ...(input.note?.trim() ? { note: input.note.trim().slice(0, 200) } : {}),
        }
      : FieldValue.delete()
  }
  await ref.set({}, { merge: true })
  await ref.update(patch)

  // SOĞUMA İÇİN AYRI BİR YAZIM YOK (2026-09-04). Bir süre listeden çıkacak işler, TİKİN KENDİSİNDEN
  // türetiliyor (`loadSnoozedItemIds`). Tik anında ikinci bir belgeye yazmak, soğumayı "o an ne
  // biliyorduk"a bağlıyordu: `hot_lead` soğuması eklendiğinde ondan ÖNCE tiklenmiş 25 lead ertesi gün
  // geri geldi. Türetmek geçmişe dönük çalışır ve sürüklenecek ikinci bir kayıt bırakmaz.

  return getChecklistDoneAction(input.dayKey)
}

// ── LEAD'İ ARADIM, SONUCU BU (owner, 2026-09-04) ────────────────────────────────────────────
//
// *"WhatsApp lead'lerini tiklendiyse bir daha çıkmasın, hatta bunlara not ekleyebilsin — 'aradım
// açmadı', 'aradım gelecek' gibi."*
//
// YENİ BİR KAVRAM UYDURULMADI. Bu tam olarak `Interaction`: `kind: 'call'` ve
// `outcome: 'reached' | 'no_answer' | 'callback'`. Model aylardır duruyordu ve bu ekran onu
// kullanmıyordu — bugünlerde üç kez tekrarlanan hatanın aynısı ("mekanizma var, çağıran yer yok").
//
// TEK EYLEM, İKİ YAZIM ve ikisi de bilinçli:
//  · `Interaction` — KALICI kayıt. Satış Hunisi'nde ve lead geçmişinde durur, bir hafta sonra satır
//    geri geldiğinde "geçen sefer ne olmuştu" sorusunun cevabı budur.
//  · Tik + kısa not — BUGÜNÜN ekranı. Satır listede üstü çizili kalırken yanında ne yazdığı görünsün.
//    Atılabilir, ve tik kaydının kendisi de öyle.
//
// Tek eylemde yapılıyor ki ikisi birbirinden ayrılmasın: not yazılıp arama kaydedilmezse, kalıcı
// olan taraf boş kalırdı.
export async function recordLeadCallAction(input: unknown) {
  const p = z
    .object({
      dayKey: z.string().min(1),
      itemId: z.string().min(1),
      // Boş olabilir: Instagram lead'inin (`ig:` satırı) telefonu yok (IG-1). 2026-11-04'e kadar `min(1)`ydi ve
      // Instagram satırında "Arama sonucu" kaydı 500 veriyordu — resepsiyon: "notlarım çalışmıyor".
      phone: z.string().default(''),
      // 2026-12-23 (owner): sonuç AYAR (`settings/leadOutcomes`) ve seçmek zorunlu değil — yalnızca not da olur.
      // Eski iki değer ('reached', 'callback') açık kalmış eski sekmeler için hâlâ kabul ediliyor.
      outcome: z.string().max(40).nullable().default(null),
      note: z.string().trim().max(200).default(''),
      remind: z.enum(REMINDER_OPTIONS.map((o) => o.id) as [ReminderOption, ...ReminderOption[]]).nullable().default(null),
    })
    .parse(input)
  const ctx = await requireTenantContext(OPS)

  const outcomes = await loadLeadOutcomes(ctx.studioId as string)
  const id = p.outcome === 'reached' ? 'ongoing' : p.outcome === 'callback' ? 'thinking' : p.outcome
  const chosen: LeadOutcome | null = id ? (outcomes.find((o) => o.id === id) ?? null) : null
  if (id && !chosen) throw new Error('Bu sonuç artık listede yok — sayfayı yenileyin.')
  if (!chosen && !p.note) throw new Error('Bir sonuç seçin ya da not yazın.')
  if (chosen?.askReminder && !p.remind) throw new Error('Bu sonuç için hatırlatma tarihi seçin.')
  // Kapatan sonuçta hatırlatma anlamsız: satır bir daha gelmeyecek.
  //
  // GEREKSİZ TEKRAR YOK (owner, 2026-12-23: *"bugün ilgilenmen gerekenler bölümü gereksiz tekrar etmesin"*).
  // Hatırlatma seçilmeden kaydedilen not (ya da hatırlatma sormayan bir sonuç) satırı hiç susturmuyordu: kişi
  // arandı, not yazıldı, satır ertesi gün ve ondan sonraki her gün aynen duruyordu. Artık o da bir temastır ve
  // eski tikin kuralını alır: 3 gün sonra, notuyla döner. Karşıdan yeni mesaj gelirse hemen döner (lead-visibility).
  const remindAt = chosen?.closesLead ? null : reminderAt(p.remind ?? '3d', Date.now())

  // Lead'in kalıcı geçmişindeki (`Interaction`) karşılığı. Enum değişmedi — yeni bir şema yok. Varsayılan dört
  // sonuç eski eşlemesini korur; operatörün eklediği sonuç bayraklarından okunur.
  const DEFAULT_INTERACTION: Record<LeadFollowUpStatus, 'reached' | 'no_answer' | 'callback'> = {
    ongoing: 'reached',
    thinking: 'callback',
    declined: 'reached',
    no_answer: 'no_answer',
  }
  const interaction = chosen
    ? (DEFAULT_INTERACTION[chosen.id as LeadFollowUpStatus] ?? (chosen.closesLead ? 'reached' : chosen.askReminder ? 'callback' : 'reached'))
    : null
  // Metin BOŞ BIRAKILAMAZ (`logInteraction` reddediyor) — sonucun adı varsayılan.
  const text = p.note.trim() || chosen?.label || ''

  // Sonuç SOHBETİN kendisine yazılır: günlük tik belgesi ertesi gün atılır, hatırlatma ve "kapandı" kalıcıdır.
  const key = p.itemId.replace(/^(wa|ig):/, '')
  try {
    const ref = adminDb().doc(`studios/${ctx.studioId}/conversations/${key}`)
    const conv = await ref.get()
    if (conv.exists) {
      const uid = ctx.actor.id as string
      const staff = await adminDb().collection('studios').doc(ctx.studioId as string).collection('staff').doc(uid).get()
      const byName = (staff.data()?.displayName as string | undefined)?.trim() || uid
      const followUp: LeadFollowUp = {
        status: chosen?.id ?? null,
        label: chosen?.label ?? '',
        closesLead: chosen?.closesLead ?? false,
        note: p.note.trim(),
        at: Date.now(),
        byName,
        remindAt,
      }
      await ref.set({ leadFollowUp: followUp }, { merge: true })
      // Geçmişin tamamı — Lead Notları sayfası (owner, 2026-12-23). Sohbetteki alan yalnızca sonuncuyu tutar.
      const c = conv.data() as Record<string, unknown>
      await appendLeadNote(ctx.studioId as string, {
        ...followUp,
        convKey: key,
        channel: c.channel === 'instagram' ? 'instagram' : 'whatsapp',
        name: convDisplayName(key, c),
        byUid: uid,
      })
    }
  } catch {
    /* sohbete yazılamadıysa arama kaydı yine atılır */
  }

  // Lead'i TELEFONDAN buluyoruz: checklist satırı `wa:{phone}` kimliğini taşıyor, lead kimliğini değil.
  try {
    const lead = p.phone ? (await new FirestoreCrmRepository(adminDb()).listLeads(ctx)).find((l) => l.phone === p.phone) : undefined
    if (lead) {
      await logInteractionAction({ kind: 'call', leadId: lead.id, memberId: null, text, outcome: interaction })
      // Kapatan sonuç Satış Hunisi'nde de kayıp: aynı gerçek iki ekranda iki farklı şey söylemesin.
      if (chosen?.closesLead && lead.stage !== 'won' && lead.stage !== 'lost') {
        // Not olarak SABİT etiket: `lead.lost` olayının payload'ı notu taşıyor ve olay silinemez (#6) —
        // resepsiyonun serbest metni isim/telefon içerebilir. Gerçek not Interaction'da ve sohbette duruyor.
        await loseLeadAction({ leadId: lead.id, reason: 'not_interested', note: LEAD_FOLLOW_UP_LABEL.declined })
      }
    }
  } catch {
    /* arama kaydı yazılamadıysa sonuç yine sohbette */
  }

  // TİK YOK, kapatan sonuç dışında: tik üç günlük soğuma başlatır ve "yarın hatırlat"ı yutardı. Görünürlüğü
  // artık hatırlatma tarihi yönetiyor (lead-visibility); hatırlatmasız not satırı her gün listede tutar.
  if (!chosen?.closesLead) return getChecklistDoneAction(p.dayKey)
  return setChecklistDoneAction({ dayKey: p.dayKey, items: [{ id: p.itemId, kind: 'hot_lead' }], done: true, note: text })
}

/** Pano penceresi: sonuç listesi ve "Düzenle" bağlantısının görünüp görünmeyeceği (ayarlar yalnızca sahibe açık). */
export async function getLeadOutcomesAction(): Promise<{ outcomes: readonly LeadOutcome[]; canEdit: boolean }> {
  const ctx = await requireTenantContext(OPS)
  return { outcomes: await loadLeadOutcomes(ctx.studioId as string), canEdit: ctx.role === 'owner' }
}

export async function saveLeadOutcomesAction(input: unknown): Promise<readonly LeadOutcome[]> {
  const list = LeadOutcomeListSchema.parse(input)
  const ctx = await requireTenantContext(['owner', 'platform_admin'] as const)
  await leadOutcomesDoc(ctx.studioId as string).set(
    { outcomes: list, updatedAt: FieldValue.serverTimestamp(), updatedBy: ctx.actor.id },
    { merge: false },
  )
  return list
}

// ── TAKİP NOTU (owner, 2026-09-18) ──────────────────────────────────────────────────────────
//
// *"Tıklayınca not olsun — ödeme yapacak şu gün falan diye, ya da iptal edecek."*
//
// Bu, tik notunun aksine ATILABİLİR DEĞİLDİR ve o yüzden günlük tik belgesinde yaşayamaz. "22 Eylül'de
// ödeyecek" bilgisi yarın lazım; bugünün belgesiyle birlikte silinirse hiç yazılmamış sayılır. Bu
// yüzden ÜYEYE bağlı, kendi belgesinde durur: borç kapanana kadar satırın altında görünür.
//
// `dueAt` (tekrar sor) satırı o güne kadar SUSTURUR. Sebebi tahsilatın kendisi: "22'sinde ödeyecek"
// diyen birini 19'unda tekrar aramak, listeyi okunmaz ve resepsiyonu rahatsız edici yapar. Soğuma
// (`checklist-snooze`) tiklerden türer ve sabittir (7 gün); bu ise KİŞİNİN VERDİĞİ tarihtir.
//
// `iptal` ayrı bir tür, çünkü ayrı bir gerçek: para değil, üyenin gideceği bilgisi. Owner'ın isteğiyle
// üyenin KENDİ kaydına da işlenir — takip notu borç kapanınca anlamını yitirir, "ayrılmak istiyor"
// ise üyenin geçmişine aittir ve orada kalmalıdır.
export async function listFollowUpsAction(): Promise<readonly FollowUpEntry[]> {
  const ctx = await requireTenantContext(OPS)
  return listFollowUps(ctx.studioId as string)
}

export async function setFollowUpAction(input: {
  memberId: string
  kind: FollowUpKind
  note: string
  /** 'YYYY-MM-DD' — "şu gün ödeyecek". Boş ⇒ satır susturulmaz, not yalnızca görünür. */
  dueDate?: string | null
}): Promise<readonly FollowUpEntry[]> {
  const p = z
    .object({
      memberId: z.string().min(1),
      kind: z.enum(['odeyecek', 'iptal', 'ulasilamadi']),
      note: z.string().max(280).default(''),
      dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    })
    .parse(input)
  const ctx = await requireTenantContext(OPS)
  const studioId = ctx.studioId as string
  const uid = ctx.actor.id as string
  const staff = await adminDb().collection('studios').doc(studioId).collection('staff').doc(uid).get()
  const byName = (staff.data()?.displayName as string | undefined)?.trim() || uid
  // Gün sonu değil gün BAŞI + 1 gün: "22'sinde ödeyecek" dendiğinde satır 23'ü sabahı geri gelir,
  // yani sözün tutulup tutulmadığı ertesi gün sorulur. TRT gününün başlangıcı (UTC+3).
  const dueAt = p.dueDate ? Date.parse(`${p.dueDate}T00:00:00Z`) - 180 * 60_000 + 86_400_000 : null

  await followUpDoc(studioId, p.memberId).set({
    kind: p.kind,
    note: p.note.trim().slice(0, 280),
    ...(dueAt ? { dueAt } : { dueAt: FieldValue.delete() }),
    byName,
    at: Date.now(),
  }, { merge: true })

  // AYRILMA NİYETİ ÜYENİN KENDİ KAYDINA DA YAZILIR (owner, 2026-09-18). Borç kapanınca takip notu
  // anlamını yitirir; "iptal edecek" ise üyenin geçmişidir. Mevcut not EZİLMEZ, üstüne eklenir.
  if (p.kind === 'iptal') {
    const repo = new FirestoreMemberRepository(adminDb())
    const m = await repo.findById(ctx, p.memberId as MemberId)
    if (m) {
      const damga = new Date().toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul' })
      const satir = `${damga} — iptal etmek istiyor${p.note.trim() ? `: ${p.note.trim()}` : ''} (${byName})`
      await updateMember({ repo, clock: systemClock }, ctx, {
        memberId: m.id,
        fullName: m.fullName,
        phone: m.phone,
        homeBranchId: m.homeBranchId,
        email: m.email,
        birthDate: m.birthDate,
        notes: m.notes ? `${m.notes}\n${satir}` : satir,
        emergencyContact: m.emergencyContact,
      })
    }
  }
  return listFollowUpsAction()
}

export async function clearFollowUpAction(memberId: string): Promise<readonly FollowUpEntry[]> {
  const ctx = await requireTenantContext(OPS)
  await followUpDoc(ctx.studioId as string, memberId).delete()
  return listFollowUpsAction()
}
