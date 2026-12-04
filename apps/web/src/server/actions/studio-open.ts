'use server'

import { requireTenantContext } from '../auth'
import { loadStudioOpen, type StudioOpenView } from '../studio-open'

// Panodaki "Açık / Kapalı" rozetinin dakikada bir tazelenmesi. Resepsiyon sekmeyi gün boyu açık
// tutuyor; sayfa yenilenmeden akşam "Kapalı"ya dönebilsin diye. Dakikada iki okuma.
export async function studioOpenAction(): Promise<StudioOpenView> {
  const ctx = await requireTenantContext(['owner', 'receptionist', 'platform_admin'])
  return loadStudioOpen(ctx, Date.now())
}
