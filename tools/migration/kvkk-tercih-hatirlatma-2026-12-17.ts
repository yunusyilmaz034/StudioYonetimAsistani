import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

import {
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_PREFS,
  FirestoreNotificationRepository,
  notify,
  standardNotificationProviders,
  systemClock,
  type MigrationRunId,
  type NotificationDeps,
  type NotificationPrefs,
  type NotificationSettings,
  type NotificationTemplate,
  type StudioId,
  type TenantContext,
} from '@studio/core'

// KVKK TERCİH HATIRLATMASI — tek seferlik (owner, 2026-12-16: "bildirimi sabah gönder").
// Kitle: aktif üye + aktif paketi var + KVKK onayına HİÇ cevap vermemiş (`consent` yok) − test hesapları
// (`settings/projection.excludedMemberIds`). Kanal: yalnız in_app + push (push üyenin kendi tercihine bağlı).
// Kategori OPERASYONEL: bu bir kampanya değil, hesabıyla ilgili yapması gereken bir şey.
// Bildirim Merkezi'nin aynı notify() hattından gider (sessiz saat, günlük limit, kayıt, idempotency).
//   pnpm tsx tools/migration/kvkk-tercih-hatirlatma-2026-12-17.ts            (kuru çalışma — sayı)
//   pnpm tsx tools/migration/kvkk-tercih-hatirlatma-2026-12-17.ts --apply
const STUDIO = 'retro'
const RUN = 'mig_kvkk_tercih_20261217'
const TEMPLATE: NotificationTemplate = {
  id: 'kvkk_tercih_hatirlatma',
  version: 1,
  name: 'KVKK tercih hatırlatması',
  category: 'operational',
  priority: 'normal',
  requiredParams: ['memberName'],
  subject: 'Kişisel veri tercihlerin',
  body: 'Kişisel verilerinle ilgili tercihlerini güncellemen gerekiyor. Uygulamayı açman yeterli, 30 saniye sürer 🌸',
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply')
  initializeApp({ projectId: 'studio-yonetim-prod' })
  const db = getFirestore()
  const s = db.doc(`studios/${STUDIO}`)

  const excluded = new Set<string>(((await s.collection('settings').doc('projection').get()).get('excludedMemberIds') as string[]) ?? [])
  const withPkg = new Set((await s.collection('entitlements').where('status', '==', 'active').get()).docs.map((d) => d.get('memberId') as string))
  const members = (await s.collection('members').where('status', '==', 'active').get()).docs
  const audience = members.filter((d) => !d.get('consent') && withPkg.has(d.id) && !excluded.has(d.id))
  const pushOn = audience.filter((d) => (d.get('notificationPrefs') as NotificationPrefs | undefined)?.push === true).length

  console.log(apply ? '── UYGULANIYOR ──' : '── KURU ÇALIŞMA ──')
  console.log(`aktif üye ${members.length} · paketli ${members.filter((d) => withPkg.has(d.id)).length} · test hariç ${excluded.size}`)
  console.log(`KİTLE (paketli + hiç cevap yok): ${audience.length} · push açık: ${pushOn} · yalnız uygulama içi: ${audience.length - pushOn}`)
  if (!apply) process.exit(0)

  // The template is written as studio data so a push retry (functions tier) resolves the same copy.
  await s.collection('notificationTemplates').doc(TEMPLATE.id).set({ ...TEMPLATE, updatedBy: RUN, updatedAt: Date.now() })

  const stored = (await s.collection('settings').doc('studio').get()).get('notifications') as NotificationSettings | undefined
  const base: NotificationSettings = stored ?? DEFAULT_NOTIFICATION_SETTINGS
  const deps: NotificationDeps = {
    repo: new FirestoreNotificationRepository(db),
    clock: systemClock,
    providers: standardNotificationProviders(db, {}),
    settings: { ...base, enabledChannels: ['in_app', 'push'] },
    utcOffsetMinutes: 180,
    loadPrefs: async (_c, id) => ({ ...DEFAULT_PREFS, ...((audience.find((d) => d.id === id)?.get('notificationPrefs') as NotificationPrefs) ?? {}) }),
    loadTemplate: async () => TEMPLATE,
  }
  const ctx: TenantContext = { studioId: STUDIO as StudioId, branchIds: [], role: 'owner', actor: { type: 'migration', id: RUN as MigrationRunId } }

  let sent = 0
  let already = 0
  const failed: Record<string, number> = {}
  for (const d of audience) {
    const r = await notify(deps, ctx, {
      intentId: `${RUN}:${d.id}`, // idempotent: a rerun sends nothing twice
      eventId: null,
      eventType: 'bulk_send',
      operationId: RUN,
      templateId: TEMPLATE.id,
      recipient: { kind: 'member', id: d.id, email: null, phone: null, displayName: d.get('fullName') as string },
      params: { memberName: d.get('fullName') as string },
    })
    if (!r.ok) failed[r.error.code] = (failed[r.error.code] ?? 0) + 1
    else if (r.value.created) sent++
    else already++
  }
  console.log(`✓ gönderildi ${sent} · zaten gitmişti ${already} · başarısız ${JSON.stringify(failed)}`)
  process.exit(0)
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
