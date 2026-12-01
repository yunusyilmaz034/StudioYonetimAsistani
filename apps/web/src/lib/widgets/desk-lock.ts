import type { OwnerDashboard } from '@/server/owner-dashboard'

// RESEPSİYON SPECIAL — panoda şifre arkasındaki kutular (owner, 2026-12-01):
// *"burada görmesini istemediğim şey üye sayısı, açık bakiye, anlaşılan tutar ve kasaya giren"*.
// Liste bir VERİ: kutu eklemek/çıkarmak bir satırdır, kutuya özel kod yazılmaz.
export const DESK_LOCKED_WIDGETS: readonly string[] = ['today.sales', 'today.collected', 'today.balance', 'members.active']

/**
 * Kilit kapalıyken tarayıcıya giden pano: kilitli kutuların beslendiği sayılar SIFIRLANMIŞ.
 * Kutuyu yalnızca gizlemek yetmez — rakam sayfanın verisinde kalırdı. Ekran bu sıfırları göstermez,
 * yerine kilit çizer (`lockedWidgets`).
 */
export function redactDeskLocked(d: OwnerDashboard): OwnerDashboard {
  return {
    ...d,
    today: { ...d.today, salesKurus: 0, collectedKurus: 0, salesByProduct: {} },
    balanceDueKurus: 0,
    activeMembers: 0,
    newMembers30d: 0,
  }
}
