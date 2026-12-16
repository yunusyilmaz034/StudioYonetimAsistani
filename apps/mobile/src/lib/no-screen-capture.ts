import { useEffect } from 'react'
import { AppState } from 'react-native'

// GİZLİLİK (owner, 2026-12-14): *"ekran fotosu almasın kimse … tüm ekranlar için"*.
//
//   Android — FLAG_SECURE: screenshot and screen recording come out black; the recent-apps preview is blank.
//   iOS 13+ — screenshot and recording show a blank screen; the app switcher shows a blur, not her data.
//
// A photo of the phone taken with another camera cannot be stopped by any app — this closes the
// one-tap leaks, not every leak. Failure is swallowed: a missing protection must never stop the app —
// which is why the module is required lazily inside a try: if its native side failed to start (the
// 2026-12-16 Android 14 outage, see app.config.js), a top-level import would take the whole app down.
export function useNoScreenCapture(): void {
  useEffect(() => {
    let sc: typeof import('expo-screen-capture')
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      sc = require('expo-screen-capture') as typeof import('expo-screen-capture')
    } catch {
      return
    }
    const on = () => {
      try {
        sc.preventScreenCaptureAsync('app').catch(() => undefined)
        sc.enableAppSwitcherProtectionAsync(0.6).catch(() => undefined)
      } catch {
        // swallowed on purpose — see above
      }
    }
    on()
    // iOS can drop the protection across a background/foreground trip; re-assert on every return.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') on() })
    return () => sub.remove()
  }, [])
}
