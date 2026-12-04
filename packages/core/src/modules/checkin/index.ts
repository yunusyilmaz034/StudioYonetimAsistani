// The checkin module's only public door (AD-29). Check-in ≠ attendance (Doc 2 §9):
// walking through the door produces occupancy, not credit consumption. It owns the
// `/checkIns` log, the `/presence` toggle state, and the branch occupancy window.
export type {
  BranchOccupancy,
  CheckIn,
  CheckInDirection,
  CheckInMethod,
  Presence,
} from './domain/types'
export * from './events'
export {
  CHECKIN_RECORD,
  type CheckInRecordPayload,
  type CheckInRecordType,
} from './commands'
export { recordCheckIn, type RecordCheckInInput } from './application/checkin'
export { openBranch, closeBranch } from './application/branch'
export { sweepAutoCheckOut, type AutoCheckOutSummary } from './application/sweep'
export { autoCheckOutDeadline, type AutoCheckOutPolicy } from './domain/decide'
// Kapı cihazlarının yaşam döngüsü — kayıt, sır döndürme, devre dışı bırakma.
export { registerDevice, requestDeviceRestart, rotateDeviceSecret, setDeviceActive } from './application/devices'
export type { DeviceTelemetry } from './domain/types'
export type { CheckinDeps, CheckinRepository, StaffCrossingPort, StaffCrossingSummary } from './application/ports'
export { FirestoreCheckinRepository } from './infrastructure/repos'

// Turnstile (v1.33) — the device at the door. Produces `member.checked_in` like every other
// crossing; the producer never appears in the event type (AD-18).
export {
  crossTurnstile,
  issueTurnstileCode,
  openTurnstileManually,
  staffCrossTurnstile,
  TURNSTILE_CODE_TTL_MS,
  type StaffCrossTurnstileResult,
  type CrossTurnstileInput,
  type CrossTurnstileResult,
} from './application/turnstile'
export type { TurnstileCode, TurnstileDevice, TurnstileDirection } from './domain/types'
// Stüdyo açık mı — turnike sinyalinden çıkarılan GÖSTERGE (owner, 2026-12-04). Giriş kilidine bağlı değil.
export { DEVICE_OFFLINE_AFTER_MS, studioOpenState, type DeviceSignal, type StudioOpenState } from './domain/open-state'
