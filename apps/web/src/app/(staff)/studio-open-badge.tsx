'use client'

import { useEffect, useState } from 'react'

import { studioOpenAction } from '@/server/actions/studio-open'
import type { StudioOpenView } from '@/server/studio-open'

const saat = (ms: number): string =>
  new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })

/**
 * "🟢 Açık · açılış 09:59" / "🔴 Kapalı · 09:59 – 21:03" (owner, 2026-12-04). Turnikenin sinyalinden;
 * dakikada bir tazelenir. Bir tazeleme başarısız olursa son bilinen durum kalır — bir rozet yüzünden
 * panoya hata basılmaz.
 */
export function StudioOpenBadge({ initial }: { initial: StudioOpenView }) {
  const [s, setS] = useState(initial)
  useEffect(() => {
    const id = setInterval(() => {
      studioOpenAction().then(setS, () => undefined)
    }, 60_000)
    return () => clearInterval(id)
  }, [])

  const detay = s.open
    ? s.openedAt !== null
      ? `açılış ${saat(s.openedAt)}`
      : null
    : s.openedAt !== null && s.closedAt !== null
      ? `${saat(s.openedAt)} – ${saat(s.closedAt)}`
      : 'bugün açılmadı'

  return (
    <div
      className={`flex min-w-[9.5rem] flex-1 items-center gap-2 rounded-lg border px-3 py-2 ${
        s.open ? 'border-success/40 bg-success/5' : 'border-destructive/40 bg-destructive/5'
      }`}
      title="Turnikelerin sinyalinden: son 5 dakikada sinyal geldiyse açık"
    >
      <span className={`size-2.5 shrink-0 rounded-full ${s.open ? 'bg-success' : 'bg-destructive'}`} aria-hidden />
      <span className={`text-sm font-semibold ${s.open ? 'text-success' : 'text-destructive'}`}>{s.open ? 'Açık' : 'Kapalı'}</span>
      {detay ? <span className="min-w-0 flex-1 truncate text-right text-xs tabular-nums text-muted-foreground">{detay}</span> : null}
    </div>
  )
}
