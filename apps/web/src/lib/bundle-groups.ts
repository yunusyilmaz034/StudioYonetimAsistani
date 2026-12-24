// Which entitlements are the parts of ONE hybrid (demet) sale (owner, 2026-12-24).
//
// A demet is one sale that grants N entitlements of the same product. Grouping them by productId
// alone was wrong the day a member renewed the same hybrid while the old one was still running: the
// panel showed both sales as one card, and "Düzenle" moved the dates of all four parts — Dilek
// Aksöz's November package was dragged to 14.12–13.01 and kept eating her new package's entries.
//
// The parts of one sale are written in the same operation, so their purchasedAt sit milliseconds
// apart; a renewal is a separate sale, days later. Parts are chained while each is within
// SAME_SALE_MS of the previous one.
export const SAME_SALE_MS = 60_000

export function groupBundleParts<T>(
  items: readonly T[],
  productOf: (t: T) => string,
  purchasedAtOf: (t: T) => number,
): T[][] {
  const byProduct = new Map<string, T[]>()
  for (const t of items) {
    const k = productOf(t)
    const g = byProduct.get(k)
    if (g) g.push(t)
    else byProduct.set(k, [t])
  }
  const groups: T[][] = []
  for (const list of byProduct.values()) {
    const sorted = [...list].sort((a, b) => purchasedAtOf(a) - purchasedAtOf(b))
    let current: T[] = []
    for (const t of sorted) {
      const last = current.at(-1)
      if (last !== undefined && purchasedAtOf(t) - purchasedAtOf(last) > SAME_SALE_MS) {
        groups.push(current)
        current = []
      }
      current.push(t)
    }
    if (current.length) groups.push(current)
  }
  return groups
}
