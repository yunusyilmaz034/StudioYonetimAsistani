'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldCheckIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { answerPortalConsentAction } from '@/server/actions/portal-consent'

// KVKK ONAY EKRANI — web portalı (owner, 2026-12-16). The mobile `app/consent.tsx`, word for word, because a
// member must read the same thing wherever she opens it.
//   • AYDINLATMA — we tell her; "Okudum, devam et" is the only required step.
//   • AÇIK RIZA — each box on its own, neither required: the portal works the same with both empty.
// Rendered by the layout over every page while the server says `needsAnswer`.
export function ConsentGate({
  noticeUrl,
  healthUrl,
  defaults,
  mode = 'gate',
}: {
  noticeUrl: string
  healthUrl: string
  defaults: { health: boolean; campaign: boolean }
  // `gate`: over every page until she answers. `page`: Profil › Kişisel verilerim, to change her answer later.
  mode?: 'gate' | 'page'
}) {
  const router = useRouter()
  const [health, setHealth] = useState(defaults.health)
  const [campaign, setCampaign] = useState(defaults.campaign)
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      const r = await answerPortalConsentAction({ health, campaign })
      if (!r.ok) {
        toast.error('Kaydedilemedi. Lütfen tekrar dene.')
        setBusy(false)
        return
      }
      if (mode === 'page') {
        toast.success('İzinlerin kaydedildi.')
        router.push('/portal/profile')
      }
      router.refresh()
    } catch {
      toast.error('Kaydedilemedi. Bağlantını kontrol edip tekrar dener misin?')
      setBusy(false)
    }
  }

  return (
    <div
      {...(mode === 'gate' ? { role: 'dialog', 'aria-modal': true } : {})}
      aria-labelledby="consent-title"
      className={mode === 'gate' ? 'fixed inset-0 z-50 overflow-y-auto bg-background' : ''}
    >
      <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 p-6">
        <div className="flex flex-col gap-2 pt-4">
          <ShieldCheckIcon className="size-8 text-primary" />
          <h1 id="consent-title" className="text-xl font-semibold text-foreground">Kişisel verilerin</h1>
          <p className="text-sm text-muted-foreground">
            Devam etmeden önce verilerini nasıl işlediğimizi okumanı istiyoruz. Aşağıdaki izinler zorunlu değil; vermezsen
            yalnızca altında yazan hizmetler verilemez.
          </p>
        </div>

        <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
          <h2 className="text-base font-semibold text-foreground">Aydınlatma metni</h2>
          <p className="text-sm text-muted-foreground">Hangi verini, hangi amaçla, kimlerle paylaşarak işlediğimizi ve haklarını anlatır.</p>
          <a href={noticeUrl} target="_blank" rel="noopener" className="text-sm font-medium text-primary underline">
            Aydınlatma metnini oku
          </a>
        </section>

        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
          <h2 className="text-base font-semibold text-foreground">İzinlerin (isteğe bağlı)</h2>
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <Checkbox checked={health} onCheckedChange={(v) => setHealth(v === true)} className="mt-0.5 size-5" />
            <span className="flex flex-col gap-1 text-sm">
              <span className="text-foreground">
                Sağlık bilgilerimin (vücut ölçümleri, beyan ettiğim rahatsızlıklar) antrenmanımın güvenli ve bana uygun
                yürütülmesi için işlenmesine açık rıza veriyorum.
              </span>
              <span className="text-muted-foreground">
                Vermezsen: vücut ölçümün alınamaz, gelişim fotoğrafın çekilemez, kalori takibi kullanılamaz, sana özel
                antrenman programı hazırlanamaz.
              </span>
              <a href={healthUrl} target="_blank" rel="noopener" className="font-medium text-primary underline" onClick={(e) => e.stopPropagation()}>
                Açık rıza metnini oku
              </a>
            </span>
          </label>
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <Checkbox checked={campaign} onCheckedChange={(v) => setCampaign(v === true)} className="mt-0.5 size-5" />
            <span className="flex flex-col gap-1 text-sm">
              <span className="text-foreground">Kampanya ve duyurulardan haberdar olmak için bana ileti gönderilmesine izin veriyorum.</span>
              <span className="text-muted-foreground">Vermezsen: kampanya ve indirim duyurularını sana gönderemeyiz.</span>
            </span>
          </label>
        </section>

        <Button size="lg" className="w-full" onClick={() => void save()} disabled={busy}>
          {busy ? 'Kaydediliyor…' : mode === 'page' ? 'Kaydet' : 'Aydınlatma metnini okudum, devam et'}
        </Button>
        <p className="pb-6 text-center text-xs text-muted-foreground">İzinlerini istediğin zaman Profil › Kişisel verilerim bölümünden açıp kapatabilirsin.</p>
      </div>
    </div>
  )
}
