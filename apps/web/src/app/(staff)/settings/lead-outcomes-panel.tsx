'use client'

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Section } from '@/components/ui/section'
import { DEFAULT_LEAD_OUTCOMES, type LeadOutcome } from '@/lib/lead-visibility'
import { isStaleDeployment, STALE_DEPLOYMENT_MESSAGE } from '@/lib/stale-deployment'
import { getLeadOutcomesAction, saveLeadOutcomesAction } from '@/server/actions/checklist'

// LEAD SONUÇLARI (owner, 2026-12-23). Panodaki "Lead sonucu" penceresinin "Ne dedi?" listesi. Her sonucun iki
// bayrağı satırın panoda ne zaman görüneceğini belirler: hatırlatma zorunlu mu, lead'i kapatıyor mu.
// Yeni sonucun kimliği bir kez üretilir ve değişmez — ad değişse de sohbetlerde yazılı seçim onu gösterir.

const newId = () => `o_${Math.random().toString(36).slice(2, 10)}`

export function LeadOutcomesPanel({ canEdit }: { canEdit: boolean }) {
  const [list, setList] = useState<LeadOutcome[] | null>(null)
  const [saved, setSaved] = useState<string>('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getLeadOutcomesAction()
      .then((r) => {
        setList([...r.outcomes])
        setSaved(JSON.stringify(r.outcomes))
      })
      .catch(() => toast.error('Lead sonuçları okunamadı.'))
  }, [])

  // "Düzenle" bağlantısı `#lead-sonuclari` ile gelir; sekme açıldıktan sonra bölüme kaydır.
  useEffect(() => {
    if (list && window.location.hash === '#lead-sonuclari') {
      document.getElementById('lead-sonuclari')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [list])

  if (!list) return null
  const dirty = JSON.stringify(list) !== saved
  const invalid = list.length === 0 || list.some((o) => !o.label.trim())

  const patch = (i: number, p: Partial<LeadOutcome>) => setList(list.map((o, j) => (j === i ? { ...o, ...p } : o)))
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const next = [...list]
    ;[next[i], next[j]] = [next[j]!, next[i]!]
    setList(next)
  }

  async function save() {
    setBusy(true)
    try {
      const r = await saveLeadOutcomesAction(list!.map((o) => ({ ...o, label: o.label.trim() })))
      setList([...r])
      setSaved(JSON.stringify(r))
      toast.success('Lead sonuçları kaydedildi.')
    } catch (e) {
      toast.error(isStaleDeployment(e) ? STALE_DEPLOYMENT_MESSAGE : 'Kaydedilemedi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div id="lead-sonuclari" className="scroll-mt-20">
      <Section title="Lead sonuçları" hint="Panodaki “Ne dedi?” listesi">
        <p className="text-sm text-muted-foreground">
          <b>Hatırlatma sorulsun</b> işaretliyse bu sonuç seçilince “Bana hatırlat” tarihi zorunludur; lead o güne kadar
          panoda görünmez. <b>Lead kapansın</b> işaretliyse lead bir daha gelmez ve Satış Hunisi’nde kaybedildi olur.
          İkisi de değilse lead her gün listede kalır. Kişi yeniden yazarsa her durumda hemen geri gelir.
        </p>

        <ul className="space-y-2">
          {list.map((o, i) => (
            <li key={o.id} className="space-y-2 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-2">
                <Input
                  value={o.label}
                  disabled={!canEdit}
                  maxLength={40}
                  onChange={(e) => patch(i, { label: e.target.value })}
                  placeholder="ör. Fiyat pahalı geldi"
                  className="flex-1"
                />
                {canEdit ? (
                  <div className="flex shrink-0 items-center">
                    <Button size="icon" variant="ghost" aria-label="Yukarı" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUpIcon className="size-4" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label="Aşağı" disabled={i === list.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDownIcon className="size-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Sil"
                      disabled={list.length === 1}
                      onClick={() => setList(list.filter((_, j) => j !== i))}
                    >
                      <Trash2Icon className="size-4" />
                    </Button>
                  </div>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={o.askReminder}
                    disabled={!canEdit || o.closesLead}
                    onCheckedChange={(v) => patch(i, { askReminder: v === true })}
                  />
                  Hatırlatma sorulsun
                </label>
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={o.closesLead}
                    disabled={!canEdit}
                    onCheckedChange={(v) => patch(i, { closesLead: v === true, ...(v === true ? { askReminder: false } : {}) })}
                  />
                  Lead kapansın (kaybedildi)
                </label>
              </div>
            </li>
          ))}
        </ul>

        {canEdit ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              disabled={list.length >= 12}
              onClick={() => setList([...list, { id: newId(), label: '', askReminder: true, closesLead: false }])}
            >
              <PlusIcon className="size-4" /> Sonuç ekle
            </Button>
            <Button variant="ghost" onClick={() => setList([...DEFAULT_LEAD_OUTCOMES])}>
              Varsayılana dön
            </Button>
            <Button className="ml-auto" disabled={!dirty || invalid || busy} onClick={() => void save()}>
              Kaydet
            </Button>
          </div>
        ) : null}
      </Section>
    </div>
  )
}
