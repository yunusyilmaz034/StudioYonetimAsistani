import type { PrincipalRole } from '@studio/core'

// THE PERMISSION MATRIX (owner, 2026-07-13 · v1.27 S1).
//
// One table, in one file, read by everything: the navigation, the page guards, and the tests. A
// matrix written down in three places is a matrix that is wrong in three different ways — and the
// way you find out is a trainer opening the kasa.
//
// ── What this is, and what it is NOT ────────────────────────────────────────────────────────
// This gates SCREENS. It is not the write authorization: every Server Action that mutates state
// still calls `requireTenantContext([...])` with its own allow-list, and that is the door that
// actually holds. This is the door that stops a trainer *seeing* the members list — a real gap
// until now, because every staff page asked "are you staff?" and none asked "which role?".
//
// ── The rule that shapes the trainer's row ──────────────────────────────────────────────────
// A trainer is staff, and she is also the person least entitled to the studio's data. She needs her
// own classes and the names of the women in them. She does not need the members list, the till, the
// funnel, or another trainer's roster. So her row is not "reception minus a few things"; it is a
// single screen built for her.

/** Every gated area of the staff app. The key IS the route. */
export type Area =
  | '/' // the owner/reception dashboard
  | '/schedule'
  | '/reservations'
  | '/checkin'
  | '/checkin/kiosk' // the self-service wall tablet — a SEPARATE area from the desk check-in screen
  | '/fitness' // Plus Phase 8 — fitness attendance & occupancy (read/report; owner + reception)
  | '/attendance'
  | '/members'
  | '/packages'
  | '/finance' // kasa · gün sonu
  | '/retail' // Ürün Sat — retail sale surface (owner + reception)
  | '/crm'
  | '/calendar'
  | '/operations' // bulk credit ops, closures — they move credits
  | '/advisor' // Plus Phase 10 — AI Insights L1 (owner-confidential decision-support)
  | '/activity'
  | '/notifications'
  | '/engagement' // Stüdyodan — owner engagement/marketing composer + content library
  | '/knowledge' // Bilgi Merkezi — the living help base; all staff read, owner edits
  | '/media' // Medya Merkezi — uploaded image library; desk browses, owner uploads/deletes
  | '/analytics'
  | '/audit'
  | '/settings' // S2
  | '/staff' // S1 — who may work here, and as what
  | '/my-classes' // the trainer's one screen
  | '/trainees' // the trainer's member screen — names + training only, no phone and no money
  | '/training' // Plus Phase 7 — exercise library + feedback center (owner + trainer)
  | '/payroll' // Plus Phase 9 — trainer payroll & commission (owner-confidential)
  | '/my-payroll' // Plus Phase 9 — the trainer's own earnings, read-only (owner + trainer)
  | '/receipt' // the printable slip reception hands a member
  | '/import' // imports: the wizard, the batch history, and the frozen BulutGym screen
  | '/reports' // S6 — the seven reports
  | '/invoices' // Fatura Takibi — which payments have had their invoice cut (owner, PIN'li)
  | '/ads' // IG-4a — Reklamlar: spend → members → revenue (owner-only, read-only)
  | '/feedback' // Geri Bildirim — in-app bug reports from staff (owner reviews)
  | '/conversations' // Faz 2 — WhatsApp AI receptionist conversations (owner + reception)
  | '/lead-notes' // Lead Notları — every lead outcome/note the desk wrote, filterable (owner + reception)
  | '/content' // IG-2a — the week's Instagram plan: shot cards + captions (team plans, owner approves)
  | '/ai-report' // Faz 2 — WhatsApp AI receptionist analytics (owner-only)
  | '/patron' // Faz 2 — AI Patron Asistanı: conversational business assistant (owner-only)
  | '/mesai' // her personelin kendi vardiyası: başla / bitir, ve owner için günün listesi

const OWNER_ONLY: readonly PrincipalRole[] = ['owner']
const DESK: readonly PrincipalRole[] = ['owner', 'receptionist']
// The kiosk tablet, plus the desk (reception mounts the same screen on a spare iPad). The kiosk role
// gets THIS area and nothing else — its one screen, and no way to reach a second.
const KIOSK: readonly PrincipalRole[] = ['owner', 'receptionist', 'kiosk']
// DESK + the trainer (owner, 2026-08-03): *"bizim hocalar biraz da resepsiyona bakıyor, o yüzden tam
// resepsiyon olmasa da rezervasyon ajandasını falan görsün."* Two screens, not a promotion — the
// members list, the till, the funnel and the reports stay closed, which is the whole point of the
// trainer having her own row rather than reception's minus a few things.
const DESK_PLUS_TRAINER: readonly PrincipalRole[] = ['owner', 'receptionist', 'trainer']

export const PERMISSIONS: Readonly<Record<Area, readonly PrincipalRole[]>> = {
  // Reception runs the day.
  '/': DESK,
  '/schedule': DESK,
  '/reservations': DESK_PLUS_TRAINER,
  '/checkin': DESK_PLUS_TRAINER,
  // The desk screen stays reception's (it shows who is inside and the expected-soon list, by name).
  // The kiosk is a DIFFERENT area: the QR scanner alone, and the only screen the kiosk role may see.
  '/checkin/kiosk': KIOSK,
  // Plus Phase 8 — occupancy & entry reports. Operational (who came, how busy), not private training
  // content, so it is reception's too. A trainer does not get it (it is the studio's usage data).
  '/fitness': DESK,
  '/attendance': DESK,
  '/members': DESK,
  '/packages': DESK,
  '/finance': DESK, // she takes the money, so she counts the till
  '/retail': DESK, // selling a bottle/towel is reception's day, not a config act
  '/crm': DESK,
  '/calendar': DESK,
  '/activity': DESK, // "ben bunu iptal etmiştim" — she needs the record of her own day
  '/notifications': DESK,
  // The help base is for everyone who works here — owner, reception AND the trainer. Reading is open;
  // editing is owner-only, enforced in the Server Action (this only gates the screen).
  '/knowledge': ['owner', 'receptionist', 'trainer'],
  // Media library — desk browses/copies; upload & delete are owner-only (enforced in the actions).
  '/media': DESK,
  // Reception hands it over, so reception prints it.
  '/receipt': DESK,

  // The owner's alone. Each of these either moves credits, reveals the business, or changes who may
  // work here — and none of them is part of reception's day.
  '/operations': OWNER_ONLY, // bulk credit ops and closures MOVE CREDITS
  // Plus Phase 10 — the advisor reveals the business (who owes, who is about to churn). Owner-first
  // decision-support; reception and trainers have no access.
  '/advisor': OWNER_ONLY,
  '/analytics': OWNER_ONLY,
  '/audit': OWNER_ONLY,
  // Stüdyodan — sending engagement/marketing content is the owner's call ("her gönderim onayında").
  '/engagement': OWNER_ONLY,
  // Geri Bildirim — staff file in-app bug reports (the "Bildir" button); the owner reviews them here.
  '/feedback': OWNER_ONLY,
  '/conversations': DESK, // reception operates the AI hand-offs; owner monitors all conversations
  '/lead-notes': DESK, // the desk writes these notes, so the desk reads them (owner, 2026-12-23)
  // IG-2a (owner, 2026-11-03): the team films, so the team sees and edits the plan; APPROVAL is the owner's,
  // enforced in the domain (`decideApprovePost`), not by this gate.
  '/content': DESK_PLUS_TRAINER,
  '/ai-report': OWNER_ONLY, // the lead funnel + efficiency — owner-confidential business intelligence
  '/patron': OWNER_ONLY, // AI Patron Asistanı — the whole business, conversational; owner's alone
  '/settings': OWNER_ONLY,
  '/staff': OWNER_ONLY,
  // Plus Phase 9 — payroll is the business's cost side. Owner-confidential; reception never, a
  // trainer never sees another trainer (she gets /my-payroll instead).
  '/payroll': OWNER_ONLY,
  // It writes forty-five member records in one press. That belongs to the owner.
  '/import': OWNER_ONLY,
  // Reports are the business, in a file, on a laptop (owner, 2026-07-13: reception does not get
  // finance reports, and bulk export is the owner's alone). The structural export test already
  // enforces the second half of that sentence.
  '/reports': OWNER_ONLY,
  // Fatura Takibi (owner, 2026-11-03): money + TC kimlik in one list. Owner's, and PIN-gated like the
  // money reports — the same unlock opens both.
  '/invoices': OWNER_ONLY,
  // IG-4a (owner, 2026-11-03): ad spend and the revenue it brought — the business itself. Owner's alone.
  '/ads': OWNER_ONLY,

  // The trainer's OWN daily classes — her week, her registers, the names of the women in front of
  // her. It is a PERSONAL screen ("Derslerim"), not a management one, so the admin panel does not
  // carry it: the owner keeps the studio-wide view (Ders Ajandası) here, and sees her own teaching
  // day by signing in with her TRAINER account (owner request, 2026-07-16). Trainer only.
  '/my-classes': ['trainer'],

  // ÜYELER, THE TRAINER'S VERSION (owner, 2026-08-30). She is being brought into the system, and the
  // work she is here to do — write a programme, record a measurement, plan around what is left of a
  // package — needs a member screen. `/members` cannot be that screen: its header carries the PHONE,
  // and its tabs carry Cari Hesap, Cüzdan, Belgeler and the whole package history. Opening that door
  // would hand her everything the owner just said she must not have.
  //
  // So this is a SECOND, narrower screen over the same members: name, active packages, programme,
  // measurements. No phone, no balance, no payment, no package history. What she may not see is not
  // hidden with CSS — it never leaves the server (see `server/trainee-query.ts`).
  //
  // WHICH members: all of them (owner's call, 2026-08-30, over the alternative of restricting her to
  // her own roster). A trainer covering another's class can work immediately; the cost, stated and
  // accepted, is that the studio's member NAMES are now readable by three more accounts.
  //
  // Trainer-only, like the two personal screens above: the owner already has the richer `/members`,
  // and adding this to her rail would put two "Üyeler" entries in it. She checks this view the way
  // she checks Derslerim — by signing in with her trainer account (the 2026-07-16 arrangement).
  '/trainees': ['trainer'],

  // Plus Phase 7 — the training workspace: the exercise library and the feedback center. This is
  // studio-content management (a shared catalogue + cross-member feedback), not a personal "my"
  // screen, so the owner keeps it. Reception is not here: she sees only a boolean "aktif program var
  // mı?" on the member card, never a member's programme or photos.
  '/training': ['owner', 'trainer'],

  // Plus Phase 9 — the trainer's OWN earnings, read-only ("Hakedişim"). A personal screen, so the
  // admin panel does not carry it — the owner sees the studio-wide Bordro here, and her own earnings
  // by signing in with her TRAINER account (owner request, 2026-07-16). Trainer only.
  '/my-payroll': ['trainer'],
  // MESAİ — herkes, çünkü herkesin bir vardiyası var (owner, 2026-09-01).
  //
  // Ekranda görünen tek şey KİŞİNİN KENDİ vardiyası; günün listesini yalnızca owner görür ve bu
  // ayrım sayfanın içinde yapılıyor, burada değil. Hoca kendi saatini yazabilmeli — bunu resepsiyona
  // sordurmak, kaydı hem geciktirir hem yanlışlar.
  '/mesai': ['owner', 'receptionist', 'trainer'],
}

export function canSee(role: PrincipalRole, area: Area): boolean {
  return PERMISSIONS[area].includes(role)
}

/**
 * Where a principal lands when she signs in.
 *
 * A trainer sent to `/` would hit the owner dashboard — which she may not see — and bounce. Her home
 * is her own screen, and it is the only one she has.
 */
export function homeFor(role: PrincipalRole): string {
  if (role === 'trainer') return '/my-classes'
  // The kiosk's only screen IS its home. Signed in on the tablet, it lands on the scanner and can go
  // nowhere else — every other area redirects right back here.
  if (role === 'kiosk') return '/checkin/kiosk'
  return '/'
}
