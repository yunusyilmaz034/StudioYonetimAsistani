import { redirect } from 'next/navigation'

import { requirePageAccess } from '@/server/auth'
import { listMemberRows } from '@/server/members-query'
import { pinIsDefault, pinUnlocked } from '@/server/report-pin'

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

  // RESEPSİYON SPECIAL ([[OR-137]], owner 2026-12-01): liste, arama, filtreler ve "Yeni Üye" ŞİFRESİZ;
  // yalnızca toplam üye sayısı ve filtre sayıları şifreli. Satırlar zaten görünür olduğundan bu bir
  // göz kilidi — veri kilidi değil; owner'ın istediği de bu ("sayıyı şifre ile görebilsin").
  const sid = ctx.studioId as string
  const [members, countsOpen] = await Promise.all([listMemberRows(ctx, Date.now()), pinUnlocked('desk', sid, String(ctx.actor.id))])

  return (
    <MembersScreen
      members={members}
      defaultBranchId={ctx.branchIds[0] ?? null}
      initialCreate={create === '1'}
      countsLocked={!countsOpen}
      deskPinDefault={countsOpen ? false : await pinIsDefault('desk', sid)}
    />
  )
}
