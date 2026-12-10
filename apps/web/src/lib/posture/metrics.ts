// POSTÜR ÖLÇÜMLERİ — saf fonksiyonlar (OR-140, deneme aşaması 2026-12-11).
//
// Input: the 33 pose landmarks MediaPipe returns (normalised 0..1, y pointing DOWN) and the image size.
// Output: angles in degrees. Nothing here touches the photo — by the time these run, the only thing
// left of the image is 33 points, and that is all the server will ever see.
//
// 2D only: every number is an angle in the camera plane, so the camera must be level and square to the
// member. The trial page exists to measure how repeatable these are before any of it is product.

export interface Landmark {
  readonly x: number
  readonly y: number
  readonly visibility?: number
}

// MediaPipe Pose landmark indices.
export const LM = {
  nose: 0,
  leftEar: 7,
  rightEar: 8,
  leftShoulder: 11,
  rightShoulder: 12,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const

type P = { x: number; y: number }
const px = (l: Landmark, w: number, h: number): P => ({ x: l.x * w, y: l.y * h })
const deg = (rad: number) => (rad * 180) / Math.PI
const round1 = (n: number) => Math.round(n * 10) / 10

/** Angle of the line a→b against the horizontal, folded to −90..90 (0 = level). */
function tiltFromHorizontal(a: P, b: P): number {
  let d = deg(Math.atan2(b.y - a.y, b.x - a.x))
  if (d > 90) d -= 180
  if (d < -90) d += 180
  return d
}

/** Angle of the line lower→upper against the vertical (0 = upper directly above lower). Signed by x. */
function leanFromVertical(lower: P, upper: P): number {
  return deg(Math.atan2(upper.x - lower.x, lower.y - upper.y))
}

/** Interior angle at b in the chain a–b–c, 0..180. */
function jointAngle(a: P, b: P, c: P): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y }
  const v2 = { x: c.x - b.x, y: c.y - b.y }
  const cos = (v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y))
  return deg(Math.acos(Math.max(-1, Math.min(1, cos))))
}

export interface FrontMetrics {
  /** Shoulder line vs horizontal; magnitude in degrees. */
  readonly shoulderTiltDeg: number
  readonly pelvisTiltDeg: number
  readonly headTiltDeg: number
  /** 180 − hip–knee–ankle angle, per leg: 0 = straight line in the frontal plane. */
  readonly leftKneeDeviationDeg: number
  readonly rightKneeDeviationDeg: number
}

export function frontMetrics(lm: readonly Landmark[], w: number, h: number): FrontMetrics {
  const g = (i: number) => px(lm[i]!, w, h)
  return {
    shoulderTiltDeg: round1(Math.abs(tiltFromHorizontal(g(LM.rightShoulder), g(LM.leftShoulder)))),
    pelvisTiltDeg: round1(Math.abs(tiltFromHorizontal(g(LM.rightHip), g(LM.leftHip)))),
    headTiltDeg: round1(Math.abs(tiltFromHorizontal(g(LM.rightEar), g(LM.leftEar)))),
    leftKneeDeviationDeg: round1(180 - jointAngle(g(LM.leftHip), g(LM.leftKnee), g(LM.leftAnkle))),
    rightKneeDeviationDeg: round1(180 - jointAngle(g(LM.rightHip), g(LM.rightKnee), g(LM.rightAnkle))),
  }
}

export interface SideMetrics {
  readonly side: 'left' | 'right'
  /** Ear ahead of shoulder, measured from the vertical; + = forward. */
  readonly forwardHeadDeg: number
  /** Shoulder ahead of hip, from the vertical; + = forward. */
  readonly shoulderForwardDeg: number
  /** Hip–knee–ankle: + = knee pushed BACK past straight (hyperextension), − = bent. */
  readonly kneeExtensionDeg: number
}

/**
 * Side view. Uses the side nearer the camera (higher visibility) and works out which way she faces from
 * the nose vs the ear, so "forward" means forward whichever way she stands.
 */
export function sideMetrics(lm: readonly Landmark[], w: number, h: number): SideMetrics {
  const vis = (i: number) => lm[i]?.visibility ?? 1
  const leftScore = vis(LM.leftEar) + vis(LM.leftShoulder) + vis(LM.leftHip) + vis(LM.leftKnee)
  const rightScore = vis(LM.rightEar) + vis(LM.rightShoulder) + vis(LM.rightHip) + vis(LM.rightKnee)
  const side = leftScore >= rightScore ? 'left' : 'right'
  const g = (i: number) => px(lm[i]!, w, h)
  const ear = g(side === 'left' ? LM.leftEar : LM.rightEar)
  const shoulder = g(side === 'left' ? LM.leftShoulder : LM.rightShoulder)
  const hip = g(side === 'left' ? LM.leftHip : LM.rightHip)
  const knee = g(side === 'left' ? LM.leftKnee : LM.rightKnee)
  const ankle = g(side === 'left' ? LM.leftAnkle : LM.rightAnkle)
  // +1 if she faces right in the image (nose to the right of the ear), −1 if left.
  const facing = g(LM.nose).x >= ear.x ? 1 : -1

  // Knee: the interior angle says how far from straight; the sign says which way — is the knee
  // behind the hip→ankle line (hyperextended) or in front of it (bent)?
  const interior = jointAngle(hip, knee, ankle)
  const cross = (ankle.x - hip.x) * (knee.y - hip.y) - (ankle.y - hip.y) * (knee.x - hip.x)
  const kneeBehind = cross * facing > 0
  return {
    side,
    forwardHeadDeg: round1(leanFromVertical(shoulder, ear) * facing),
    shoulderForwardDeg: round1(leanFromVertical(hip, shoulder) * facing),
    kneeExtensionDeg: round1((180 - interior) * (kneeBehind ? 1 : -1)),
  }
}

/** Mean and spread (max − min) per key, across repeated captures of the same person. */
export function repeatability<T extends object>(rows: readonly T[]): Record<string, { mean: number; spread: number }> {
  const out: Record<string, { mean: number; spread: number }> = {}
  if (rows.length === 0) return out
  for (const key of Object.keys(rows[0]!)) {
    const vals = rows.map((r) => (r as Record<string, unknown>)[key]).filter((v): v is number => typeof v === 'number')
    if (vals.length !== rows.length) continue
    out[key] = { mean: round1(vals.reduce((a, b) => a + b, 0) / vals.length), spread: round1(Math.max(...vals) - Math.min(...vals)) }
  }
  return out
}
