import { DEFAULT_STUDIO_CONFIG, FirestoreCheckinRepository, studioOpenState, type TenantContext } from '@studio/core'

import { adminDb } from './firebase-admin'

/** Ekrana giden şekil: saatler epoch ms, açık/kapalı. */
export interface StudioOpenView {
  readonly open: boolean
  readonly openedAt: number | null
  readonly closedAt: number | null
}

/**
 * Stüdyo şu an açık mı (owner, 2026-12-04) — turnike cihazlarının son sinyalinden. Cihaz başına bir
 * okuma (bugün iki). Yazmaz, hiçbir kilidi açıp kapatmaz; `branch.isOpen`'dan bilerek bağımsız.
 */
export async function loadStudioOpen(ctx: TenantContext, now: number): Promise<StudioOpenView> {
  const devices = await new FirestoreCheckinRepository(adminDb()).listDevices(ctx)
  const s = studioOpenState(devices, now as never, DEFAULT_STUDIO_CONFIG.utcOffsetMinutes)
  return {
    open: s.open,
    openedAt: s.openedAt === null ? null : Number(s.openedAt),
    closedAt: s.open ? null : s.closedAt === null ? null : Number(s.closedAt),
  }
}
