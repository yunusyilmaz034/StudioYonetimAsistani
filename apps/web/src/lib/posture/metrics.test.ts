import { describe, expect, it } from 'vitest'

import { frontMetrics, LM, repeatability, sideMetrics, type Landmark } from './metrics'

// Builds a 33-landmark array from pixel points on a 1000×1000 image (so normalised = px / 1000).
function pose(points: Partial<Record<keyof typeof LM, readonly [number, number]>>): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }))
  for (const [k, [x, y]] of Object.entries(points) as [keyof typeof LM, readonly [number, number]][]) lm[LM[k]] = { x: x / 1000, y: y / 1000, visibility: 0.99 }
  return lm
}

describe('frontMetrics', () => {
  it('a level, straight stance reads zero everywhere', () => {
    const m = frontMetrics(
      pose({ rightEar: [460, 100], leftEar: [540, 100], rightShoulder: [400, 200], leftShoulder: [600, 200], rightHip: [430, 500], leftHip: [570, 500], rightKnee: [430, 700], leftKnee: [570, 700], rightAnkle: [430, 900], leftAnkle: [570, 900] }),
      1000,
      1000,
    )
    expect(m).toEqual({ shoulderTiltDeg: 0, pelvisTiltDeg: 0, headTiltDeg: 0, leftKneeDeviationDeg: 0, rightKneeDeviationDeg: 0 })
  })

  it('a dropped shoulder reads as its angle, whichever side', () => {
    // 200 px apart, one side 20 px lower → atan(20/200) ≈ 5.7°
    const m = frontMetrics(pose({ rightShoulder: [400, 220], leftShoulder: [600, 200], rightHip: [430, 500], leftHip: [570, 500], rightEar: [460, 100], leftEar: [540, 100], rightKnee: [430, 700], leftKnee: [570, 700], rightAnkle: [430, 900], leftAnkle: [570, 900] }), 1000, 1000)
    expect(m.shoulderTiltDeg).toBe(5.7)
  })
})

describe('sideMetrics', () => {
  // Facing RIGHT: nose to the right of the ear. Hip above ankle, straight leg.
  const base = { leftEar: [500, 100], nose: [540, 110], leftShoulder: [500, 200], leftHip: [500, 500], leftKnee: [500, 700], leftAnkle: [500, 900] } as const

  it('ear straight above the shoulder reads 0 forward head', () => {
    expect(sideMetrics(pose({ ...base }), 1000, 1000).forwardHeadDeg).toBe(0)
  })

  it('ear ahead of the shoulder is POSITIVE when she faces right…', () => {
    const m = sideMetrics(pose({ ...base, leftEar: [530, 100], nose: [570, 110] }), 1000, 1000)
    expect(m.forwardHeadDeg).toBeCloseTo(16.7, 1) // atan(30/100)
  })

  it('…and still positive when she faces left (mirror image)', () => {
    const mirror = pose({ leftEar: [470, 100], nose: [430, 110], leftShoulder: [500, 200], leftHip: [500, 500], leftKnee: [500, 700], leftAnkle: [500, 900] })
    expect(sideMetrics(mirror, 1000, 1000).forwardHeadDeg).toBeCloseTo(16.7, 1)
  })

  it('a knee pushed back past straight is positive (hyperextension); a bent knee is negative', () => {
    expect(sideMetrics(pose({ ...base, leftKnee: [480, 700] }), 1000, 1000).kneeExtensionDeg).toBeGreaterThan(0)
    expect(sideMetrics(pose({ ...base, leftKnee: [520, 700] }), 1000, 1000).kneeExtensionDeg).toBeLessThan(0)
  })
})

describe('repeatability', () => {
  it('reports mean and max−min spread per metric', () => {
    expect(repeatability([{ a: 10, b: 1 }, { a: 12, b: 1 }, { a: 11, b: 1 }])).toEqual({ a: { mean: 11, spread: 2 }, b: { mean: 1, spread: 0 } })
  })
})
