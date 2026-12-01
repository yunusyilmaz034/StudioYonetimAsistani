import { redirect } from 'next/navigation'

import { requirePageAccess } from '@/server/auth'
import { listMemberRows } from '@/server/members-query'
import { pinIsDefault, pinUnlocked } from '@/server/report-pin'

import { ReportPinGate } from '../reports/pin-gate'

import { MembersScreen } from './members-screen'

// Server component: authenticate, then read the studio's members once (server-side)
// and hand them to the client screen, which searches the cached list locally
// (DEBT-001). Writes go through Server Actions (owner + reception).
export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ member?: string; new?: string }>
}) {
  const ctx = await requirePageAccess('/members')

  const { member, new: create } = await searchParams
  // Legacy drill-through: a member id now opens its dedicated workspace (v1.18, D1).
  if (member) {
    redirect(`/members/${member}`)
  }

  // RESEPSİYON SPECIAL (owner, 2026-12-01): üye LİSTESİ şifreli — üye sayısı, borçlu filtresi, bakiyeler.
  // Tek üyenin kartı (/members/[id]) açık kalır: masa takvimden, panodan, check-in'den oraya gidip satış
  // yapıyor (owner seçimi: "sadece liste"). Kilit kapalıyken liste HİÇ okunmuyor.
  const sid = ctx.studioId as string
  if (!(await pinUnlocked('desk', sid, String(ctx.actor.id)))) {
    return <ReportPinGate kind="desk" varsayilan={await pinIsDefault('desk', sid)} title="Üyeler — Resepsiyon Special" />
  }

  const members = await listMemberRows(ctx, Date.now())

  return (
    <MembersScreen
      members={members}
      defaultBranchId={ctx.branchIds[0] ?? null}
      initialCreate={create === '1'}
    />
  )
}
