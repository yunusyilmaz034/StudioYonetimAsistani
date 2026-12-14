import { useEffect } from 'react'
import { AppState } from 'react-native'
import * as ScreenCapture from 'expo-screen-capture'

// GİZLİLİK (owner, 2026-12-14): *"ekran fotosu almasın kimse … tüm ekranlar için"*.
//
//   Android — FLAG_SECURE: screenshot and screen recording come out black; the recent-apps preview is blank.
//   iOS 13+ — screenshot and recording show a blank screen; the app switcher shows a blur, not her data.
//
// A photo of the phone taken with another camera cannot be stopped by any app — this closes the
// one-tap leaks, not every leak. Failure is swallowed: a missing protection must never stop the app.
export function useNoScreenCapture(): void {
  useEffect(() => {
    const on = () => {
      ScreenCapture.preventScreenCaptureAsync('app').catch(() => undefined)
      ScreenCapture.enableAppSwitcherProtectionAsync(0.6).catch(() => undefined)
    }
    on()
    // iOS can drop the protection across a background/foreground trip; re-assert on every return.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') on() })
    return () => sub.remove()
  }, [])
}
