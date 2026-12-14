import 'server-only'

import { FirestoreIdentityRepository, type StaffUserId, type TenantContext } from '@studio/core'

import { adminDb } from './firebase-admin'

const ROLE_TR: Record<string, string> = { owner: 'Yönetici', receptionist: 'Resepsiyon', trainer: 'Eğitmen', platform_admin: 'Platform', kiosk: 'Kiosk' }

/** The name stamped on the panel watermark (owner, 2026-12-14). Staff name, else the role — never empty. */
export async function watermarkName(ctx: TenantContext): Promise<string> {
  const staff = await new FirestoreIdentityRepository(adminDb()).getStaff(ctx, ctx.actor.id as StaffUserId).catch(() => null)
  return staff?.displayName?.trim() || ROLE_TR[ctx.role] || ctx.role
}
