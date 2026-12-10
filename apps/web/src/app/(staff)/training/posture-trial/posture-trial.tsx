'use client'

import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { frontMetrics, repeatability, sideMetrics, type FrontMetrics, type Landmark, type SideMetrics } from '@/lib/posture/metrics'

// Runs MediaPipe Pose IN THE BROWSER. The photo is decoded, measured and dropped inside this tab: no
// upload, no server action, no storage. The library and model files are fetched from Google's public
// hosting — that is a download TO the tablet; nothing about the member goes the other way.
const TASKS_VERSION = '0.10.35'
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}/wasm`
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task'
const GATE_DEG = 3 // the plan's bar: three captures of one person must agree within ±3°

type View = 'front' | 'side'
type Detector = { detect: (img: HTMLImageElement) => { landmarks: Landmark[][] } }

const LABELS: Record<string, string> = {
  shoulderTiltDeg: 'Omuz eğimi',
  pelvisTiltDeg: 'Pelvis eğimi',
  headTiltDeg: 'Baş eğimi',
  leftKneeDeviationDeg: 'Sol diz sapması',
  rightKneeDeviationDeg: 'Sağ diz sapması',
  forwardHeadDeg: 'Baş öne',
  shoulderForwardDeg: 'Omuz öne',
  kneeExtensionDeg: 'Diz geriye (+) / bükük (−)',
}

const CONNECTIONS: readonly [number, number][] = [
  [7, 11], [8, 12], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28],
]

export function PostureTrial() {
  const detector = useRef<Detector | null>(null)
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const [status, setStatus] = useState('Model yükleniyor…')
  const [view, setView] = useState<View>('front')
  const [front, setFront] = useState<FrontMetrics[]>([])
  const [side, setSide] = useState<Omit<SideMetrics, 'side'>[]>([])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
        const fileset = await FilesetResolver.forVisionTasks(WASM_URL)
        const lm = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
          runningMode: 'IMAGE',
          numPoses: 1,
        })
        if (!cancelled) {
          detector.current = lm as unknown as Detector
          setStatus('Hazır. Görünümü seç, fotoğraf çek.')
        }
      } catch (e) {
        if (!cancelled) setStatus(`Model yüklenemedi: ${(e as Error).message}`)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function onFile(file: File | undefined) {
    if (!file || !detector.current) return
    setStatus('Ölçülüyor…')
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      const res = detector.current.detect(img)
      const lm = res.landmarks[0]
      if (!lm) {
        setStatus('Kişi bulunamadı. Tam boy, karşıdan/yandan tekrar çek.')
        return
      }
      draw(img, lm)
      const w = img.naturalWidth
      const h = img.naturalHeight
      if (view === 'front') setFront((r) => [...r, frontMetrics(lm, w, h)])
      else {
        const s = sideMetrics(lm, w, h)
        setSide((r) => [...r, { forwardHeadDeg: s.forwardHeadDeg, shoulderForwardDeg: s.shoulderForwardDeg, kneeExtensionDeg: s.kneeExtensionDeg }])
      }
      setStatus('Ölçüldü. Noktaların doğru yere oturduğunu kontrol et.')
    } finally {
      URL.revokeObjectURL(url) // the photo is gone; only the numbers above remain
    }
  }

  function draw(img: HTMLImageElement, lm: Landmark[]) {
    const c = canvas.current
    if (!c) return
    const scale = Math.min(1, 640 / img.naturalWidth)
    c.width = img.naturalWidth * scale
    c.height = img.naturalHeight * scale
    const g = c.getContext('2d')
    if (!g) return
    g.drawImage(img, 0, 0, c.width, c.height)
    g.strokeStyle = '#14b8a6'
    g.lineWidth = 3
    for (const [a, b] of CONNECTIONS) {
      g.beginPath()
      g.moveTo(lm[a]!.x * c.width, lm[a]!.y * c.height)
      g.lineTo(lm[b]!.x * c.width, lm[b]!.y * c.height)
      g.stroke()
    }
    g.fillStyle = '#f59e0b'
    for (const i of [0, 7, 8, 11, 12, 23, 24, 25, 26, 27, 28]) {
      g.beginPath()
      g.arc(lm[i]!.x * c.width, lm[i]!.y * c.height, 5, 0, Math.PI * 2)
      g.fill()
    }
  }

  const rows = view === 'front' ? front : side
  const summary = repeatability(rows as object[])

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <PageHeader title="Postür denemesi" description="Aynı kişiyi 3 kez çek; sonuçlar ±3° içinde mi? Hiçbir şey kaydedilmez, fotoğraf bu sekmeden çıkmaz." />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant={view === 'front' ? 'default' : 'outline'} onClick={() => setView('front')}>Önden</Button>
        <Button variant={view === 'side' ? 'default' : 'outline'} onClick={() => setView('side')}>Yandan</Button>
        <label className="inline-flex cursor-pointer items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          Fotoğraf çek
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        <Button variant="ghost" onClick={() => (view === 'front' ? setFront([]) : setSide([]))}>Bu görünümü sıfırla</Button>
      </div>
      <p className="text-sm text-muted-foreground">{status}</p>
      <canvas ref={canvas} className="max-w-full rounded-md border" />
      {rows.length > 0 ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1">Ölçüm</th>
              {rows.map((_, i) => <th key={i} className="py-1">#{i + 1}</th>)}
              <th className="py-1">Ort.</th>
              <th className="py-1">Fark</th>
            </tr>
          </thead>
          <tbody>
            {Object.keys(rows[0]!).map((k) => {
              const s = summary[k]
              const ok = s ? s.spread <= GATE_DEG : true
              return (
                <tr key={k} className="border-t">
                  <td className="py-1">{LABELS[k] ?? k}</td>
                  {rows.map((r, i) => <td key={i} className="py-1">{(r as unknown as Record<string, number>)[k]}°</td>)}
                  <td className="py-1">{s?.mean}°</td>
                  <td className={`py-1 font-medium ${rows.length >= 2 ? (ok ? 'text-emerald-600' : 'text-red-600') : ''}`}>{rows.length >= 2 ? `${s?.spread}°` : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : null}
      <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
        <li>Tablet sabit (tripod), göğüs yüksekliğinde ve dik; kişi zemindeki işarette, 2,5–3 m uzakta, tam boy.</li>
        <li>Dar kıyafet; saç kulağı kapatmasın. Her çekimden önce kişi bir adım atıp yerine dönsün.</li>
        <li>Yeşil fark ≤ 3°: tutarlı. Kırmızı: o ölçüm bu kurulumla güvenilir değil.</li>
      </ul>
    </div>
  )
}
