import { describe, expect, it } from 'vitest'

import { youtubeEmbedUrl } from './client'

const ID = 'LXkCrxn3caQ'
const BASE = `https://www.youtube-nocookie.com/embed/${ID}?rel=0&playsinline=1&autoplay=1&mute=1&loop=1&playlist=${ID}&modestbranding=1`

describe('youtubeEmbedUrl — muted loop, optional clip window (owner, 2026-12-15)', () => {
  it('a plain link plays muted and loops', () => {
    expect(youtubeEmbedUrl(`https://www.youtube.com/watch?v=${ID}`)).toBe(BASE)
    expect(youtubeEmbedUrl(`https://youtu.be/${ID}`)).toBe(BASE)
    expect(youtubeEmbedUrl(`https://www.youtube.com/shorts/${ID}`)).toBe(BASE)
  })
  it('start/end seconds cut the clip to the movement', () => {
    expect(youtubeEmbedUrl(`https://www.youtube.com/watch?v=${ID}&start=4&end=14`)).toBe(`${BASE}&start=4&end=14`)
  })
  it('a share link with t= starts there', () => {
    expect(youtubeEmbedUrl(`https://youtu.be/${ID}?t=7`)).toBe(`${BASE}&start=7`)
    expect(youtubeEmbedUrl(`https://youtu.be/${ID}?t=7s`)).toBe(`${BASE}&start=7`)
  })
  it('an end before the start is ignored, not obeyed', () => {
    expect(youtubeEmbedUrl(`https://www.youtube.com/watch?v=${ID}&start=10&end=5`)).toBe(`${BASE}&start=10`)
  })
  it('no id → null', () => {
    expect(youtubeEmbedUrl('https://example.com/video')).toBeNull()
    expect(youtubeEmbedUrl(null)).toBeNull()
  })
})
