import type { ReactNode } from 'react'

import { AnalyticsSetup } from '@/components/analytics-setup'
import { AppShell } from '@/components/app-nav'
import { PwaSetup } from '@/components/pwa-setup'
import { ReportButton } from '@/components/report-button'
import { ScreenGuard } from '@/components/screen-guard'
import { TurnstileDock } from '@/components/turnstile-dock'
import { VersionWatch } from '@/components/version-watch'
import { ThemeStyle } from '@/components/theme-style'
import { Toaster } from '@/components/ui/sonner'
import { UndoProvider } from '@/lib/undo'
import { CheckInToaster } from './checkin-toaster'
import { DoorRefusalToaster } from './door-refusal-toaster'
import { PaymentToaster } from './payment-toaster'
import { WhatsAppDock } from './whatsapp-dock'
import { getTenantContext } from '@/server/auth'
import { getStudioName, getStudioTheme } from '@/server/theme'
import { watermarkName } from '@/server/watermark-name'

// The STAFF application shell — owner / reception / trainer only.
//
// It lives in a route group so that it is not merely *hidden* on member surfaces: it never
// enters their render tree at all. `/portal/*` and `/invite/*` sit outside this group, so the
// admin sidebar cannot leak into them through a forgotten condition — there is no condition.
export default async function StaffLayout({ children }: { children: ReactNode }) {
  const ctx = await getTenantContext()

  // No session, no shell. There is deliberately NO fallback role: guessing a role in order to draw
  // a navigation is how you draw the reception menu for somebody who is not reception. Every page
  // inside this layout runs `requirePageAccess`, which redirects an unauthenticated visitor to
  // `/login` — so an empty frame here is what a signed-out request sees for the instant before it
  // is sent away, and it shows her nothing.
  if (!ctx) return <>{children}</>

  // The studio's chosen palette + type size (PF-12), injected once for the whole staff app — and the
  // name that goes in the masthead beside it. Both are the STUDIO's, not the platform's: the panel
  // wears its customer's identity, never its vendor's (PRODUCT-ROADMAP §9).
  const [theme, studioName, who] = await Promise.all([getStudioTheme(ctx.studioId), getStudioName(ctx.studioId), watermarkName(ctx)])

  // The KIOSK role gets NO shell — no sidebar, no nav, no way to reach a second screen. The wall
  // tablet is signed in once and shows exactly one thing (its own page renders full-screen). Drawing
  // the admin navigation around it, even a navigation derived to be empty, is a door we do not build.
  if (ctx.role === 'kiosk') {
    return (
      <>
        <ThemeStyle theme={theme} />
        <Toaster />
        {children}
      </>
    )
  }

  // The nav is DERIVED from the permission matrix (`lib/permissions.ts`) — the same table the page
  // guard reads. A link nobody may follow is never drawn, and the two can never disagree, because
  // there is only one of them.
  // ── The Toaster is mounted ONCE, here (Alpha Review, 2026-07-13) ──────────────────────────
  //
  // Fourteen screens mounted their own and four did not — and on those four, every `toast.error` the
  // code fires rendered NOTHING. Settings saved or refused: silence. A staff role changed or refused:
  // silence. The trainer's attendance mark failing and rolling itself back: silence, on the only
  // screen she has.
  //
  // A screen that decides for itself whether the user can be told about a failure is a screen that
  // will one day decide no. So it is not the screen's decision any more.
  return (
    <AppShell role={ctx.role} studioName={studioName}>
      <ThemeStyle theme={theme} />
      <Toaster />
      {/* GİZLİLİK (owner, 2026-12-14) — filigran + PrintScreen/yazdırma karartma, her personel ekranında. */}
      <ScreenGuard who={who} />
      {/* BU SEKME ESKİDİ Mİ? (owner, 2026-09-22) — gün içinde çıkan bir deploy, açık kalan sekmedeki
          Server Action'ları sunucuda bırakmaz: üye kaydı ve paket satışı "Kaydedilemedi" der, ve
          tekrar denemek asla çalışmaz. Çalışan revizyonun adı sayfaya gömülüyor; bileşen onu
          sunucudakiyle karşılaştırıyor. Arka plandaki sekme sessizce yenilenir, öndeki sorar. */}
      <VersionWatch current={process.env.K_REVISION ?? 'dev'} />
      {/* PF-36 — desk-only: a green/red toast when a member checks in (from the kiosk or the desk).
          Owner + reception; NOT trainer (she never sees the members list), NOT kiosk (its own overlay). */}
      {ctx.role === 'owner' || ctx.role === 'receptionist' ? <CheckInToaster studioId={ctx.studioId} /> : null}
      {/* Giremeyen üye — kırmızı, kendiliğinden kapanmayan uyarı (owner, 2026-10-08). */}
      {ctx.role === 'owner' || ctx.role === 'receptionist' ? <DoorRefusalToaster /> : null}
      {/* A green toast when a PAYTR payment lands — the Sanal POS charge, or a shared link paid later
          (borç kapandı / cüzdana yüklendi). Owner + reception only. */}
      {ctx.role === 'owner' || ctx.role === 'receptionist' ? <PaymentToaster studioId={ctx.studioId} /> : null}
      {/* The WhatsApp AI receptionist operator dock — a floating right-side chat that survives page
          navigation; the AI hands off here. Owner + reception only. */}
      {ctx.role === 'owner' || ctx.role === 'receptionist' ? <WhatsAppDock /> : null}
      {/* TURNİKE, HER EKRANDA (owner, 2026-09-13). Düğme Check-in ekranında zaten vardı ve sorun
          tam olarak oydu: kapıyı açman gereken an, o ekranda olduğun an değil. Kargo gelir, misafir
          gelir, telefonu ölmüş bir üye bekler — resepsiyon o sırada üye kartında ya da tahsilattadır.
          EĞİTMENE GÖSTERİLMİYOR: kapıyı açmak bir resepsiyon yetkisi, ve eğitmen bu panelin en az
          veri gören kullanıcısı. */}
      {ctx.role === 'owner' || ctx.role === 'receptionist' ? <TurnstileDock /> : null}
      {/* Non-PII analytics context (studio + staff role) + the global error sink. No name/phone. */}
      <AnalyticsSetup studioId={ctx.studioId} role={ctx.role} />
      {/* Undo/Redo is a pure UX layer over compensating actions (Phase 2 Edit Experience). */}
      <UndoProvider>{children}</UndoProvider>
      {/* Admin PWA: register the SW + the iOS "Ana Ekrana Ekle" hint so the panel installs from the link. */}
      <PwaSetup />
      {/* "Bildir" — in-app bug report on every staff screen; lands in the owner's Geri Bildirim list. */}
      <ReportButton />
    </AppShell>
  )
}
