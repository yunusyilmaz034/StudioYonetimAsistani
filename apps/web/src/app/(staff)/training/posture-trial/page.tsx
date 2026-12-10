import { requirePageAccess } from '@/server/auth'

import { PostureTrial } from './posture-trial'

// POSTÜR DENEMESİ (OR-140, 2026-12-11) — owner + trainer. Not a product screen: it answers one question
// before anything is built — does the same person, photographed three times, get the same numbers?
// Nothing is saved anywhere; the photo never leaves this browser tab.
export default async function PostureTrialPage() {
  await requirePageAccess('/training')
  return <PostureTrial />
}
