import type { Metadata } from 'next'
import { CheckCircle2Icon, ShieldCheckIcon, XCircleIcon } from 'lucide-react'

import { headers } from 'next/headers'

import { getPublicProductsAction } from '@/server/actions/payments'
import { agentChannelConfig, publicPackages, publicStudio } from '@/server/agent-channel/data'
import { gymJsonLd } from '@/server/agent-channel/shape'

import { UyelikForm } from './uyelik-form'
import { Toaster } from '@/components/ui/sonner'

// The WhatsApp / Instagram link preview: the studio's real name + a reassuring line. Server-side, reads
// the same public action the page renders from.
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ s?: string }> }): Promise<Metadata> {
  const sp = await searchParams
  const studioId = sp.s ?? ''
  const res = studioId ? await getPublicProductsAction({ studioId }) : ({ ok: false, studioName: 'Stüdyo' } as const)
  const studio = res.studioName
  const title = `${studio} · Online Üyelik`
  const description = `${studio} paketlerini online al. Güvenli ödeme, hemen aktif üyelik.`
  return {
    title,
    description,
    openGraph: { title, description, siteName: studio, type: 'website' },
    twitter: { card: 'summary', title, description },
  }
}

// ONLINE ÜYELİK SATIŞI — the PUBLIC sales page. Outside the (staff) route group, so no staff shell and no
// auth ever runs. Anyone with the link (web homepage, WhatsApp, Instagram) opens it, picks a package, and
// pays by card via PAYTR. On success the member is created-or-found and the package granted by the
// verified callback; an app invite is sent by WhatsApp. `?s=` carries the studio; `?ok`/`?fail` are PAYTR's return.
export default async function UyelikPage({
  searchParams,
}: {
  searchParams: Promise<{ s?: string; p?: string; ok?: string; fail?: string; utm_source?: string }>
}) {
  const sp = await searchParams
  const studioId = sp.s ?? ''
  const res = studioId ? await getPublicProductsAction({ studioId }) : ({ ok: false as const, studioName: 'Stüdyo', items: [] })
  const jsonLd = studioId ? await salesPageJsonLd(studioId) : null

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      {jsonLd ? (
        // FAZ AG-1 — machine-readable studio + offers for search engines and AI assistants. Only when the
        // studio turned the agent channel on. `<` is escaped so no catalogue text can close the script tag.
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      ) : null}
      <div className="flex flex-col items-center gap-1.5 text-center">
        <p className="text-lg font-semibold text-foreground">{res.studioName}</p>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <ShieldCheckIcon className="size-4" />
          <span className="text-sm font-medium">Online Üyelik · Güvenli Ödeme</span>
        </div>
      </div>

      {sp.ok ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 text-center">
          <CheckCircle2Icon className="size-10 text-emerald-600" />
          <p className="text-lg font-semibold text-foreground">Ödemen alındı, teşekkürler! 🌸</p>
          {/* Deliberately NOT "üyeliğin hazır". Reception creates it by hand now (owner, 2026-08-05),
              so the message promises what actually happens next and says who to call meanwhile. */}
          <p className="text-sm text-muted-foreground">
            Ödemeniz alınmıştır. {res.studioName} resepsiyonu en kısa sürede üyeliğinizi oluşturup davetiyenizi
            gönderecektir.
          </p>
          {'contactPhone' in res && res.contactPhone ? (
            <p className="text-sm text-muted-foreground">
              Sorularınız için{' '}
              <a href={`tel:${res.contactPhone.replace(/\s/g, '')}`} className="font-medium text-foreground underline">
                {res.contactPhone}
              </a>{' '}
              numaralı telefondan bize ulaşabilirsiniz.
            </p>
          ) : null}
          <p className="text-xs text-muted-foreground">Bu mesaj otomatik olarak oluşturulmuştur.</p>
        </div>
      ) : sp.fail ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-6 text-center">
          <XCircleIcon className="size-10 text-danger" />
          <p className="text-lg font-semibold text-foreground">Ödeme tamamlanamadı</p>
          <p className="text-sm text-muted-foreground">Tekrar deneyebilirsin — kartından bir çekim yapılmadı.</p>
        </div>
      ) : null}

      {!res.ok || !studioId ? (
        <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          Bu bağlantı geçersiz görünüyor. Lütfen stüdyodan güncel bağlantıyı iste.
        </p>
      ) : res.items.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          Şu anda online satışa açık paket yok. Lütfen stüdyoyla iletişime geç.
        </p>
      ) : (
        <UyelikForm
          studioId={studioId}
          items={res.items}
          {...(sp.p ? { initialProductId: sp.p } : {})}
          {...(sp.utm_source ? { source: sp.utm_source } : {})}
        />
      )}

      <p className="text-center text-xs text-muted-foreground">
        Ödemeler lisanslı ödeme kuruluşunun güvenli altyapısı ile alınır. Kart bilgilerin bizde saklanmaz.
      </p>
      {/* The customer-facing payment pages live OUTSIDE the (staff) layout, where the app
          mounts its only Toaster. Without this, every `toast.error` on this page — a refused
          checkout, an invalid phone — was called and rendered nowhere, and the screen simply
          did nothing. */}
      <Toaster />
    </main>
  )
}

async function salesPageJsonLd(studioId: string): Promise<Record<string, unknown> | null> {
  const config = await agentChannelConfig(studioId)
  if (!config) return null
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? ''
  const origin =
    host && !host.startsWith('localhost')
      ? `${h.get('x-forwarded-proto') ?? 'https'}://${host}`
      : (process.env.PUBLIC_APP_URL ?? '').replace(/\/+$/, '')
  const [studio, packages] = await Promise.all([publicStudio(studioId, config), publicPackages(studioId, origin, 'schema_org')])
  return gymJsonLd(studio, packages, `${origin}/uyelik?s=${encodeURIComponent(studioId)}`)
}
