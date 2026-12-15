// EGZERSİZ VİDEOLARI — kısa, sessiz, tek tarz (owner, 2026-12-15).
//
//   pnpm tsx tools/migration/exercise-videos-2026-12-15.ts            ← dry run: old → new per exercise
//   pnpm tsx tools/migration/exercise-videos-2026-12-15.ts --apply
//
// Owner: *"var olan videoların bazıları çok kötü gereksiz, konuşma olmasın sadece video da hareketi göstersin
// bitsin öyle bulman lazım"*. The library's 47 links came from 14 channels, 6 s – 11 min, most with a
// voice-over; 5 exercises had none. The replacements (beside this file, `.json`) are mostly one channel's
// 11–26 s demo clips (PureGym, 38 of 52), the rest the shortest on-topic demos found; every one was
// checked to allow embedding. Played muted and looped (`youtubeEmbedUrl`).
//
// Written through `upsertExercise`, so each change is an `exercise.*` event under a migration principal
// (#5) and the exercise's version goes up. The old link is in the JSON — rollback is the same script
// with the columns swapped. Programme snapshots are NOT rewritten (immutable); the app now prefers the
// library's current video over the snapshot's copy.
import { readFileSync } from 'node:fs'

import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

import { FirestoreTrainingRepository, systemClock, upsertExercise, type MigrationRunId, type StudioId, type TenantContext } from '@studio/core'

const apply = process.argv.includes('--apply')
const rows = JSON.parse(readFileSync(new URL('./exercise-videos-2026-12-15.json', import.meta.url), 'utf8')) as {
  id: string; name: string; old: string | null; new: string
}[]

initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'studio-yonetim-prod' })
const db = getFirestore()
const ctx: TenantContext = {
  studioId: 'retro' as StudioId,
  branchIds: [],
  role: 'owner',
  actor: { type: 'migration', id: 'mig_exercise_videos_20261215' as MigrationRunId },
}

async function main(): Promise<void> {
  const deps = { repo: new FirestoreTrainingRepository(db), clock: systemClock }
  let changed = 0, same = 0, drift = 0
  for (const r of rows) {
    const ex = await deps.repo.getExercise(ctx, r.id)
    if (!ex) { console.log(`  ✗ ${r.name}: hareket yok`); drift++; continue }
    if (ex.videoUrl === r.new) { same++; continue }
    // Someone changed the link since the list was made: leave theirs alone.
    if ((ex.videoUrl ?? null) !== r.old) { console.log(`  ⚠ ${r.name}: link değişmiş (${ex.videoUrl}) — atlandı`); drift++; continue }
    console.log(`  ${apply ? '✓' : '·'} ${r.name}: ${r.old ?? '(yok)'} → ${r.new}`)
    if (apply) {
      const res = await upsertExercise(deps, ctx, { ...ex, id: ex.id, videoUrl: r.new }, 'migration')
      if (!res.ok) { console.log(`    HATA ${JSON.stringify(res.error)}`); continue }
    }
    changed++
  }
  console.log(`\n${apply ? 'YAZILDI' : 'DRY RUN'}: ${changed} değişti · ${same} zaten yeni · ${drift} atlandı`)
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1) })
