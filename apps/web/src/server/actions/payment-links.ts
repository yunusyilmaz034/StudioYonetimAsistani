'use server'

import {
  createPaymentLink,
  deactivatePaymentLink,
  FirestorePaymentLinkRepository,
  FirestorePaytrCollectionRepository,
  money,
  systemClock,
} from '@studio/core'
import { z } from 'zod'

import { requireTenantContext } from '../auth'
import { adminDb } from '../firebase-admin'

// PF-37 — the settings-side link generator. The owner creates a shareable PAYTR payment link (a fixed
// amount + installment cap + label); the public `/pay/[linkId]` page turns it into a real PAYTR
// checkout. Creating/retiring a link is owner-only; reception may read the list to share one.
const OWNER = ['owner', 'platform_admin'] as const
const OPS = ['owner', 'receptionist', 'platform_admin'] as const

const deps = () => ({
  linkRepo: new FirestorePaymentLinkRepository(adminDb()),
  collectionRepo: new FirestorePaytrCollectionRepository(adminDb()),
  clock: systemClock,
})

export interface PaymentLinkRow {
  readonly id: string
  readonly label: string
  readonly amountKurus: number
  readonly maxInstallments: number
  readonly createdAt: number
  /** OR-147: the WhatsApp assistant may send this link by itself. */
  readonly aiAllowed: boolean
}

const aiDoc = (sid: string) => adminDb().doc(`studios/${sid}/settings/ai`)

export async function listPaymentLinksAction(): Promise<readonly PaymentLinkRow[]> {
  const ctx = await requireTenantContext(OPS)
  const [links, ai] = await Promise.all([
    new FirestorePaymentLinkRepository(adminDb()).listActive(ctx),
    aiDoc(ctx.studioId).get(),
  ])
  const allowed = new Set((ai.get('paymentLinkIds') as string[] | undefined) ?? [])
  return links.map((l) => ({
    aiAllowed: allowed.has(l.id),
    id: l.id,
    label: l.label,
    amountKurus: l.amount.amount,
    maxInstallments: l.maxInstallments,
    createdAt: l.createdAt,
  }))
}

export async function createPaymentLinkAction(input: unknown) {
  const p = z
    .object({
      label: z.string().min(1).max(120),
      amountKurus: z.number().int().positive(),
      maxInstallments: z.number().int().min(1).max(12),
    })
    .parse(input)
  const ctx = await requireTenantContext(OWNER)
  return createPaymentLink(deps(), ctx, {
    label: p.label,
    amount: money(p.amountKurus),
    maxInstallments: p.maxInstallments,
  })
}

export async function deactivatePaymentLinkAction(input: unknown) {
  const p = z.object({ linkId: z.string().min(1) }).parse(input)
  const ctx = await requireTenantContext(OWNER)
  return deactivatePaymentLink(deps(), ctx, p.linkId)
}

// OR-147 (owner, 2026-12-23): which ready-made links the WhatsApp assistant may send without a human.
// Owner-only, like creating a link: it decides what a customer can be asked to pay without anyone at
// the desk seeing it first. Stored on the assistant's own settings doc; a retired link drops out on
// the webhook side because only ACTIVE links are ever offered (ai-payment-link.ts).
export async function setPaymentLinkAiAllowedAction(input: unknown) {
  const p = z.object({ linkId: z.string().min(1).max(80), allowed: z.boolean() }).parse(input)
  const ctx = await requireTenantContext(OWNER)
  const link = await new FirestorePaymentLinkRepository(adminDb()).get(ctx, p.linkId)
  if (!link || !link.active) return { ok: false as const }
  const ref = aiDoc(ctx.studioId)
  await adminDb().runTransaction(async (tx) => {
    const current = ((await tx.get(ref)).get('paymentLinkIds') as string[] | undefined) ?? []
    const next = p.allowed ? [...current.filter((id) => id !== p.linkId), p.linkId] : current.filter((id) => id !== p.linkId)
    tx.set(ref, { paymentLinkIds: next.slice(0, 10) }, { merge: true })
  })
  return { ok: true as const }
}
