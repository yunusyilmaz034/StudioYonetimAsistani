'use client'

import { useEffect, useMemo, useState } from 'react'

// GİZLİLİK (owner, 2026-12-14): *"ekran fotosu almasın kimse … web de"*.
//
// A browser CANNOT stop a screenshot — no web page can (macOS ⌘⇧4, Windows Snipping Tool, a phone camera
// aimed at the monitor). So the panel does the two things that ARE possible:
//   1. a faint watermark on every screen: who is signed in + the minute. A leaked picture names its source.
//   2. the obvious one-key leaks are blanked: PrintScreen (screen goes white for a moment, clipboard is
//      overwritten) and printing / "save as PDF" (prints an empty page — see the @media print rule).
export function ScreenGuard({ who }: { who: string }) {
  const [now, setNow] = useState(() => new Date())
  const [blank, setBlank] = useState(false)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'PrintScreen') return
      setBlank(true)
      void navigator.clipboard?.writeText('').catch(() => undefined)
      setTimeout(() => setBlank(false), 1500)
    }
    window.addEventListener('keyup', onKey)
    window.addEventListener('keydown', onKey)
    return () => {
      clearInterval(t)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const stamp = `${who} · ${now.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`
  const tile = useMemo(() => {
    const esc = stamp.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200"><text x="0" y="110" transform="rotate(-24 180 100)" font-family="system-ui,sans-serif" font-size="14" fill="currentColor">${esc}</text></svg>`
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg).replace(/currentColor/g, '%23808080')}")`
  }, [stamp])

  return (
    <>
      <style>{'@media print { body * { visibility: hidden !important; } body::after { content: "Bu ekran yazdırılamaz."; visibility: visible; } }'}</style>
      <div
        aria-hidden
        data-slot="screen-watermark"
        className="pointer-events-none fixed inset-0 z-[2147483646] select-none"
        style={{ backgroundImage: tile, backgroundRepeat: 'repeat', opacity: 0.09 }}
      />
      {blank ? <div aria-hidden className="fixed inset-0 z-[2147483647] bg-white" /> : null}
    </>
  )
}
